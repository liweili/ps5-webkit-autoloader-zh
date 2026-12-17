// 仅负责展示：通过独立构建器的 await --js 钩子运行。
// 保留真正的控制台、载荷和漏洞利用逻辑于本文档中。
(function () {
  'use strict';
  var output = document.getElementById('console');
  if (!output || document.getElementById('loader')) return;

  function element(tag, id, parent, text) {
    var node = document.createElement(tag);
    node.id = id;
    if (text) node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  var loader = element('main', 'loader', document.body);
  var wrapper = element('div', 'logWrapper', loader);
  wrapper.appendChild(output);
  var progress = element('div', 'progressContainer', loader);
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuemax', '100');
  var bar = element('div', 'progressBar', progress);
  var label = element('div', 'progressLabel', progress);
  var config = window.WKAL_PAGE || {};
  if (config.version) {
    document.title = 'WebKit Autoloader v' + config.version + ' by PLK' +
      (config.buildTime ? ' (built ' + config.buildTime + ')' : '');
  }
  var footer = element('div', 'footer', document.body);
  element('div', 'buildInfo', footer, 'WebKit Autoloader' +
    (config.version ? ' v' + config.version : '') + ' by PLK' +
    (config.buildTime ? ' (built ' + config.buildTime + ')' : ''));
  var source = element('div', 'sourceInfo', footer, '本项目为免费开源软件：');
  var link = element('a', 'sourceLink', source, 'github.com/itsPLK/ps5-webkit-autoloader');
  link.href = 'https://github.com/itsPLK/ps5-webkit-autoloader';

  var percent = 0;
  var finished = false;
  var sent = false;
  function update(next, message, state) {
    percent = Math.max(percent, next);
    bar.style.width = percent + '%';
    label.textContent = message;
    progress.setAttribute('aria-valuenow', String(percent));
    progress.setAttribute('aria-valuetext', message);
    progress.setAttribute('data-state', state || 'running');
  }
  update(0, '正在启动 WebKit 漏洞利用...');

  function readLine(line) {
    var text = line.textContent || '';
    var error = /(?:^|\s)log-(?:error|minus)(?:\s|$)/.test(line.className);
    // 队列汇总由 remote-loader 运行时输出，保持英文；同时兼容中文文案。
    var summary = /queue finished: \d+\/\d+ completed, (\d+) failed|队列完成：\d+\/\d+ 已完成，(\d+) 失败/.exec(text);
    if (summary) {
      finished = true;
      var fails = Number(summary[1] !== undefined ? summary[1] : summary[2]);
      if (fails !== 0) update(percent, '自动加载失败。请查看上方日志。', 'error');
      else update(100, sent ? '自动加载完成。' : '载荷发送完成。', 'done');
      return;
    }
    if (/queue stopped:|队列已停止：/.test(text)) {
      finished = true;
      if (error) update(percent, '已停止。请查看上方日志。', 'error');
      else if (/ELF 加载器已在.*接受连接|ELF loader is already accepting connections/.test(text))
        update(100, 'ELF 加载器已在运行，无需操作。', 'done');
      else update(percent, '已停止。请查看上方日志。', 'stopped');
      return;
    }
    if (error) {
      update(percent, '发生错误。请查看上方日志。', 'error');
      return;
    }
    if (finished) return;
    // 下列标记既匹配本仓库汉化后的载荷日志，也兼容上游英文日志。
    if (/自动加载：已发送 \d+ 字节|Autoload: sent \d+ bytes/.test(text)) {
      sent = true;
      update(98, '正在完成自动加载...');
    } else if (/正在暂存并发送|自动加载：正在暂存|Staging and sending|Autoload: staging/i.test(text)) update(95, '正在加载自动加载载荷...');
    else if (/Wobkot Relapse completed|Created bin thread|kernel exploit complete, we are root/i.test(text)) update(90, 'ELF 加载器就绪...');
    else if (/Achieved jailbreak|ps9_stage4.*PASS|已取得越狱/i.test(text)) update(80, '权限已就绪...');
    else if (/Achieved (?:unrestricted kernel RW|kernel ARW)|ps8_stage3.*PASS/i.test(text)) update(65, '内核读写已就绪...');
    else if (/Wobkot Relapse|===RELAPSE===|kernel exploit starting/i.test(text)) update(40, '正在启动内核漏洞利用...');
    else if (/Wobkot userland ready|Achieved ROP/i.test(text)) update(30, 'WebKit 就绪...');
    else if (/Achieved ARW/i.test(text)) update(20, '正在准备 WebKit...');
    else if (/Starting Wobkot userland/i.test(text)) update(10, '正在启动 WebKit 漏洞利用...');
    else {
      var stage = /\bSTAGE\s*([0-5])\b/i.exec(text);
      if (stage) update(40 + Number(stage[1]) * 10, '正在运行内核漏洞利用...');
    }
  }

  // 观察原生日志，而不是替换 writeLog 或模块 API。
  // 只处理发生变化的行，包括原地更新的阶段提示。
  var observer = new MutationObserver(function (records) {
    var changed = [];
    function remember(node) {
      if (node.nodeType !== 1) node = node.parentNode;
      while (node && node.parentNode !== output) node = node.parentNode;
      if (node && changed.indexOf(node) < 0) changed.push(node);
    }
    records.forEach(function (record) {
      if (record.target === output) {
        for (var i = 0; i < record.addedNodes.length; i++) remember(record.addedNodes[i]);
      } else remember(record.target);
    });
    changed.forEach(readLine);
    while (output.children.length > 80) output.removeChild(output.firstElementChild);
    wrapper.scrollTop = wrapper.scrollHeight;
  });
  observer.observe(output, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
}());
