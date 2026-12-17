# PC 设置主机

设置主机由 remote-loader 的 `tools/build_host.py` 构建；本仓库不维护独立的 DNS/HTTPS 实现。生成的 `webkit-autoloader-host_v<version>.py` 内嵌了基于 Wobkot 的模块化页面，其中包含安装器 ELF 和一份 TLS 证书。选择编排器在所有支持的固件上调用 Wobkot Relapse。它只需要 Python 标准库。

英文原版见 [README.en.md](README.en.md)。

运行生成的脚本，将 PS5 的 DNS 指向你 PC 的 IP，然后打开**设置 → 用户指南**。页面会运行漏洞利用和安装器；安装完成后重启主机。在端口 53/443 需要提升权限的系统上，请使用 sudo 运行主机程序。

如需在不使用 DNS 或 HTTPS 的情况下进行本地 HTTP 检查：

```sh
python3 webkit-autoloader-host_v<version>.py --no-dns --no-https --http-port 8123
```

使用 `--help` 查看上游主机程序的选项。`--extract <directory>` 可解压内嵌页面。使用 `./build_release.sh` 构建两个带版本号的产物，或从现有安装器仅构建主机程序：

```sh
make host HOST_PAYLOAD=webkit-autoloader-installer_v<version>.elf
```
