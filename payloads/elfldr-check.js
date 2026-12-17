// 首个载荷：当本地回环上已有 ELF 加载器在接受连接时，在内核漏洞利用或自动加载前停止。
// 运行器已准备好 WebKit/ROP，因此这里可以在不发送任何数据、也不需要 krw 的情况下
// 探测原始 TCP 套接字。
const NR = { SOCKET: 0x61, CONNECT: 0x62, CLOSE: 6 };

return async function (api) {
  let fd = -1;
  try {
    const addr = api.p.malloc(16, 1);
    for (let i = 0; i < 16; i++) api.p.write1(addr.add32(i), 0);
    // sockaddr_in：长度、AF_INET、网络字节序端口 9021、127.0.0.1。
    [16, 2, 0x23, 0x3d, 127, 0, 0, 1].forEach((v, i) => api.p.write1(addr.add32(i), v));

    const socket = await api.chain.syscall(NR.SOCKET, 2, 1, 0);
    if ((socket.low | 0) === -1) throw new Error('无法创建 ELF 加载器探测套接字。');
    fd = socket.low | 0;
    const connected = await api.chain.syscall(NR.CONNECT, fd, addr, 16);
    if ((connected.low | 0) === 0) {
      api.stopQueue('ELF 加载器已在 127.0.0.1:9021 接受连接');
      await api.log('ELF 加载器已在运行。跳过内核漏洞利用和自动加载。', 'success');
    } else {
      await api.log('9021 端口上没有 ELF 加载器在接受连接。继续。', 'info');
    }
  } catch (error) {
    // 探测意外失败并不能证明可以安全地再次执行漏洞利用。
    // 队列在出错时通常继续，因此这里显式停止。
    api.stopQueue('无法检查 ELF 加载器是否已在运行');
    throw error;
  } finally {
    if (fd >= 0) {
      try {
        const closed = await api.chain.syscall(NR.CLOSE, fd);
        if ((closed.low | 0) === -1) throw new Error('无法关闭 ELF 加载器探测套接字。');
      } catch (error) {
        api.stopQueue('无法关闭 ELF 加载器探测套接字');
        throw error;
      }
    }
  }
};
