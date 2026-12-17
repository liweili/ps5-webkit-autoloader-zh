'use strict';
/**
 * GitHub 发布助手（ps5-webkit-autoloader-zh 简体中文版）。
 *
 * 用法：
 *   node tools/publish.js create-repo <token>   创建远程仓库
 *   node tools/publish.js push <token>          推送代码
 *   node tools/publish.js all <token>           一步完成创建 + 推送
 *
 * token 需具备 repo 权限（Personal Access Token / classic）。
 *
 * 网络说明：
 *   本机 Steam++ 会在 hosts 里把 api.github.com 等指向 127.0.0.1，
 *   导致 REST API 不通。本脚本直查 8.8.8.8 拿到真实 IP，
 *   并在 TLS 层保留原域名，绕过 hosts 劫持。
 */

const https = require('https');
const dns = require('dns');
const { execSync } = require('child_process');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OWNER = 'liweili';
const REPO = 'ps5-webkit-autoloader-zh';
const BRANCH = 'master';

// ---------------------------------------------------------------- DNS 绕过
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

// ---------------------------------------------------------------- API
async function api(token, method, path_, body) {
  const data = body ? JSON.stringify(body) : null;
  const opts = await requestOptions('api.github.com', {
    path: path_,
    method,
    headers: {
      'User-Agent': 'wk-autoloader-zh-publisher',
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

// ---------------------------------------------------------------- 建仓库
async function createRepo(token) {
  console.log(`检查仓库 ${OWNER}/${REPO} ...`);
  const chk = await api(token, 'GET', `/repos/${OWNER}/${REPO}`);
  if (chk.status === 200) {
    console.log('  仓库已存在，跳过创建');
    return true;
  }
  if (chk.status !== 404) {
    console.error('  ✗ 查询失败:', chk.status, chk.json && chk.json.message);
    return false;
  }
  console.log('  仓库不存在，正在创建...');
  const res = await api(token, 'POST', '/user/repos', {
    name: REPO,
    description: 'PS5 WebKit Autoloader 简体中文版 —— 文档、界面、日志与通知全量汉化',
    homepage: 'https://github.com/itsPLK/ps5-webkit-autoloader',
    private: false,
    auto_init: false,
    has_wiki: false,
    has_issues: true,
    has_projects: false,
    has_downloads: true,
    topics: ['ps5', 'webkit', 'autoloader', 'jailbreak', 'elfldr', 'chinese', 'localization', 'zh-cn'],
  });
  if (res.status === 201) {
    console.log(`  ✓ 创建成功: https://github.com/${OWNER}/${REPO}`);
    return true;
  }
  console.error('  ✗ 创建失败:', res.status, res.json && res.json.message);
  return false;
}

// ---------------------------------------------------------------- 推代码
function pushCode(token) {
  // 全局 insteadOf 重写到 ghfast.top 镜像，ref 状态常不同步；
  // 用隔离的全局配置绕开重写，同时保留 schannel 后端。
  const url = `https://${token}@github.com/${OWNER}/${REPO}.git`;
  console.log(`推送 ${BRANCH} 分支到 ${OWNER}/${REPO} ...`);
  const env = {
    ...process.env,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
  };
  const cmd = [
    'git',
    '-c http.sslBackend=schannel',
    '-c http.schannelCheckRevoke=false',
    'push', '-u', `"${url}"`, BRANCH,
  ].join(' ');
  try {
    execSync(cmd, { cwd: ROOT, stdio: 'inherit', env });
    console.log('  ✓ 推送完成');
    return true;
  } catch (e) {
    console.error('  ✗ 推送失败:', e.message);
    return false;
  }
}

// ---------------------------------------------------------------- 主流程
async function main() {
  const [cmd, token] = process.argv.slice(2);
  if (!cmd || !token) {
    console.log('用法: node tools/publish.js <create-repo|push|all> <token>');
    process.exit(1);
  }
  try {
    if (cmd === 'create-repo') {
      process.exit(await createRepo(token) ? 0 : 1);
    } else if (cmd === 'push') {
      process.exit(pushCode(token) ? 0 : 1);
    } else if (cmd === 'all') {
      if (!await createRepo(token)) process.exit(1);
      process.exit(pushCode(token) ? 0 : 1);
    } else {
      console.error('未知命令:', cmd);
      process.exit(1);
    }
  } catch (e) {
    console.error('执行失败:', e.message);
    process.exit(1);
  }
}

main();
