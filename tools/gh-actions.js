'use strict';
/**
 * GitHub Actions / Release 工具（ps5-webkit-autoloader-zh）。
 *
 * 用法：
 *   node tools/gh-actions.js dispatch <token> <workflow_file>
 *   node tools/gh-actions.js runs <token> <workflow_file>
 *   node tools/gh-actions.js artifacts <token> <run_id>
 *   node tools/gh-actions.js download <token> <artifact_id> <outfile>
 *   node tools/gh-actions.js release <token> <tag> <title> <bodyfile> [asset...]
 *   node tools/gh-actions.js upload <token> <tag> <asset...>
 *
 * 本机 hosts 把 api.github.com / objects.githubusercontent.com 等劫持到
 * 127.0.0.1，所以所有请求都用 8.8.8.8 直查真实 IP + 自定义 lookup。
 */

const https = require('https');
const dns = require('dns');
const fs = require('fs');
const path = require('path');

const OWNER = 'liweili';
const REPO = 'ps5-webkit-autoloader-zh';
const UA = 'wk-autoloader-zh-actions';

const resolver = new dns.Resolver();
resolver.setServers(['8.8.8.8', '1.1.1.1']);
const ipCache = new Map();

function resolveRealIp(hostname) {
  if (ipCache.has(hostname)) return ipCache.get(hostname);
  return new Promise((resolve) => {
    resolver.resolve4(hostname, (err, addresses) => {
      if (err || !addresses || !addresses.length) {
        ipCache.set(hostname, null);
        resolve(null);
        return;
      }
      const ip = addresses[0];
      ipCache.set(hostname, ip);
      resolve(ip);
    });
  });
}

async function requestOptions(hostname, extra) {
  const ip = await resolveRealIp(hostname);
  const opts = { hostname, ...extra };
  if (ip) {
    opts.lookup = (host, lookupOpts, cb) => {
      if (lookupOpts && lookupOpts.all) return cb(null, [{ address: ip, family: 4 }]);
      return cb(null, ip, 4);
    };
  }
  return opts;
}

async function api(token, method, path_, body) {
  const data = body ? JSON.stringify(body) : null;
  const opts = await requestOptions('api.github.com', {
    path: path_,
    method,
    headers: {
      'User-Agent': UA,
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}),
    },
  });
  return new Promise((resolve, reject) => {
    const req = https.request(opts, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch (e) { /* 非 JSON */ }
        resolve({ status: res.statusCode, json, text });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

/** 跟随 302 下载（每跳都要独立做 DNS 绕过） */
function downloadTo(url, token, outfile, depth = 0) {
  const u = new URL(url);
  const isApi = /(^|\.)github\.com$/.test(u.hostname);
  return requestOptions(u.hostname, {
    path: u.pathname + u.search,
    method: 'GET',
    headers: {
      'User-Agent': UA,
      'Accept': '*/*',
      ...(isApi && token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  }).then((opts) => new Promise((resolve, reject) => {
    const req = https.request(opts, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        if (depth > 6) return reject(new Error('重定向次数过多'));
        const next = new URL(res.headers.location, url).toString();
        console.log(`  → ${u.hostname} ⇒ ${new URL(next).hostname}`);
        return resolve(downloadTo(next, token, outfile, depth + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode} @ ${u.hostname}`));
      }
      const ws = fs.createWriteStream(outfile);
      res.pipe(ws);
      ws.on('finish', () => resolve());
      ws.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  }));
}

function uploadAsset(token, uploadUrl, name, file) {
  return (async () => {
    const url = new URL(uploadUrl);
    const stat = fs.statSync(file);
    const opts = await requestOptions(url.hostname, {
      path: url.pathname + '?name=' + encodeURIComponent(name),
      method: 'POST',
      headers: {
        'User-Agent': UA,
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'Content-Length': stat.size,
      },
    });
    return new Promise((resolve) => {
      const req = https.request(opts, (res) => {
        let body = '';
        res.on('data', (c) => { body += c; });
        res.on('end', () => {
          if (res.statusCode === 201) resolve(true);
          else { console.error(`  ✗ HTTP ${res.statusCode}: ${body.slice(0, 300)}`); resolve(false); }
        });
      });
      req.on('error', (e) => { console.error(`  ✗ ${e.message}`); resolve(false); });
      fs.createReadStream(file).pipe(req);
    });
  })();
}

function printJson(label, res) {
  console.log(`${label}: HTTP ${res.status}`);
  if (res.json) console.log(JSON.stringify(res.json, null, 2));
  else console.log(res.text.slice(0, 500));
}

async function main() {
  const [cmd, token, a, b, c, ...rest] = process.argv.slice(2);
  if (!cmd || !token) {
    console.log('用法: node tools/gh-actions.js <dispatch|runs|artifacts|download|release|upload> <token> ...');
    process.exit(1);
  }
  if (cmd === 'dispatch') {
    const res = await api(token, 'POST', `/repos/${OWNER}/${REPO}/actions/workflows/${a}/dispatches`, { ref: 'master' });
    console.log(`触发工作流 ${a}: HTTP ${res.status} ${res.text.slice(0, 200)}`);
    process.exit(res.status === 204 ? 0 : 1);
  } else if (cmd === 'runs') {
    printJson('工作流运行记录', await api(token, 'GET', `/repos/${OWNER}/${REPO}/actions/workflows/${a}/runs?per_page=5`));
  } else if (cmd === 'jobs') {
    printJson('任务步骤', await api(token, 'GET', `/repos/${OWNER}/${REPO}/actions/runs/${a}/jobs`));
  } else if (cmd === 'logs') {
    await downloadTo(`https://api.github.com/repos/${OWNER}/${REPO}/actions/runs/${a}/logs`, token, b);
    console.log(`  ✓ 日志已下载到 ${b} (${fs.statSync(b).size} 字节)`);
  } else if (cmd === 'artifacts') {
    printJson('构建产物', await api(token, 'GET', `/repos/${OWNER}/${REPO}/actions/runs/${a}/artifacts`));
  } else if (cmd === 'download') {
    await downloadTo(`https://api.github.com/repos/${OWNER}/${REPO}/actions/artifacts/${a}/zip`, token, b);
    console.log(`  ✓ 已下载到 ${b} (${fs.statSync(b).size} 字节)`);
  } else if (cmd === 'release') {
    const body = fs.readFileSync(c, 'utf8');
    const res = await api(token, 'POST', `/repos/${OWNER}/${REPO}/releases`, {
      tag_name: a, name: b, body, draft: false, prerelease: false,
    });
    if (res.status !== 201) { console.error(`创建 Release 失败: HTTP ${res.status} ${res.text.slice(0, 400)}`); process.exit(1); }
    console.log(`  ✓ Release 已创建: ${res.json.html_url}`);
    const uploadBase = res.json.upload_url.replace(/\{[^}]*\}$/, '');
    for (const f of rest) {
      const name = path.basename(f);
      process.stdout.write(`  上传 ${name} ... `);
      console.log(await uploadAsset(token, uploadBase, name, f) ? '✓' : '✗');
    }
  } else if (cmd === 'upload') {
    const rel = await api(token, 'GET', `/repos/${OWNER}/${REPO}/releases/tags/${a}`);
    if (rel.status !== 200) { console.error(`找不到 Release ${a}: HTTP ${rel.status}`); process.exit(1); }
    const uploadBase = rel.json.upload_url.replace(/\{[^}]*\}$/, '');
    for (const f of [b, ...rest]) {
      const name = path.basename(f);
      process.stdout.write(`  上传 ${name} ... `);
      console.log(await uploadAsset(token, uploadBase, name, f) ? '✓' : '✗');
    }
  } else if (cmd === 'del-asset') {
    const res = await api(token, 'DELETE', `/repos/${OWNER}/${REPO}/releases/assets/${a}`);
    console.log(`删除附件 ${a}: HTTP ${res.status}`);
    process.exit([200, 204].includes(res.status) ? 0 : 1);
  } else {
    console.error('未知命令:', cmd);
    process.exit(1);
  }
}

main().catch((e) => { console.error('执行失败:', e.message); process.exit(1); });
