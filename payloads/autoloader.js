// PS5 WebKit 自动加载器：统一编排器。
//
// 1. 检查本地回环端口 9021 上是否已有 ELF 加载器在监听。
// 2. 检查进程是否已破解（uid 0）。
// 3. 如需漏洞利用，则调用 Wobkot Relapse。
// 4. 在内核漏洞利用运行前预取所有需要的资源。
// 5. 通过 api.executePayload() 执行 Wobkot Relapse。
// 6. 执行 autoload.js，把目标 ELF 暂存并流式发送到 9021 端口的 elfldr。

const NR = {
  SOCKET: 0x61,
  CONNECT: 0x62,
  CLOSE: 6,
  GETUID: 24,
};

function failed(val) {
  return (val.low | 0) === -1;
}

async function isElfldrRunning(api) {
  let fd = -1;
  try {
    const addr = api.p.malloc(16, 1);
    for (let i = 0; i < 16; i++) api.p.write1(addr.add32(i), 0);
    // sockaddr_in：长度 16、AF_INET (2)、端口 9021 (0x233d)、127.0.0.1
    [16, 2, 0x23, 0x3d, 127, 0, 0, 1].forEach((v, i) => api.p.write1(addr.add32(i), v));

    const socket = await api.chain.syscall(NR.SOCKET, 2, 1, 0);
    if (failed(socket)) return false;
    fd = socket.low | 0;

    const connected = await api.chain.syscall(NR.CONNECT, fd, addr, 16);
    return (connected.low | 0) === 0;
  } catch {
    return false;
  } finally {
    if (fd >= 0) {
      try { await api.chain.syscall(NR.CLOSE, fd); } catch {}
    }
  }
}

async function isJailbroken(api) {
  try {
    const uid = await api.chain.syscall(NR.GETUID);
    return (uid.low | 0) === 0;
  } catch {
    return false;
  }
}

function selectExploit() {
  return {
    file: "payloads/relapse.js",
    fallback: "relapse.js",
    args: [],
    reason: "Wobkot Relapse",
  };
}

async function fetchText(primary, fallback) {
  try {
    const res = await fetch(primary);
    if (res.ok) return await res.text();
  } catch (e) {}
  if (fallback) {
    const res2 = await fetch(fallback);
    if (res2.ok) return await res2.text();
  }
  throw new Error("无法加载 " + primary);
}

return async function (api) {
  await api.log("[*] WebKit 自动加载器已初始化", "info");

  // 第 1 步：检查 ELF 加载器是否已在运行
  const elfldrActive = await isElfldrRunning(api);
  if (elfldrActive) {
    await api.log("[+] ELF 加载器已在 127.0.0.1:9021 上处于活动状态。跳过内核漏洞利用和自动加载。", "success");
    return;
  }

  await api.log("[*] 9021 端口上没有活动的 ELF 加载器。", "info");

  // 第 2 步：检查是否已破解
  const jailbroken = await isJailbroken(api);
  if (jailbroken) {
    await api.log("[+] 进程已破解（uid 0）。跳过内核漏洞利用和自动加载。", "success");
    return;
  }

  // 第 3 步：确定要运行的漏洞利用
  const choice = selectExploit(api);
  await api.log(`[*] 自动分发：已选择 ${choice.file}（${choice.reason}）`, "info");

  // 第 4 步：在内核漏洞利用运行前预取所有需要的资源
  const exploitCode = await fetchText(choice.file, choice.fallback);
  const autoloadCode = await fetchText("payloads/autoload.js", "autoload.js");

  const elfName = (api && Array.isArray(api.args) && api.args[0]) || "autoload.elf";
  await api.log(`[*] 正在预取 ${elfName}...`, "info");
  let elfBytes = null;
  try {
    const elfResp = await fetch(elfName);
    if (elfResp.ok) {
      elfBytes = await elfResp.arrayBuffer();
    }
  } catch (e) {}

  // 第 5 步：运行选定的漏洞利用
  const exploitResult = await api.executePayload(exploitCode, choice.args || []);
  if (exploitResult && exploitResult.failed)
    throw new Error(choice.file + " 失败；拒绝发送 ELF 载荷");

  // 第 6 步：传输自动加载器 ELF 载荷
  await api.log(`[*] 正在暂存并发送 ${elfName}...`, "info");
  await api.executePayload(autoloadCode, [elfName, elfBytes]);
};
