<p align="center">
 <img src="./assets/icon.svg" width="128" />
</p>
<h1 align="center">PS5 WebKit 自动加载器（简体中文版）</h1>
&nbsp;
<p align="center">自动加载 WebKit 漏洞利用程序与你的 ELF 载荷。<br>支持固件 <b>3.00&ndash;13.60</b>。</p>

<p align="center">
    <b>其他自动加载器：</b><br>
    <a href="https://github.com/itsPLK/ps5-y2jb-autoloader">Y2JB</a> |
    <a href="https://github.com/itsPLK/ps5-bdjb-autoloader">BD-JB</a> |
    <a href="https://github.com/itsPLK/ps5-lua-autoloader">Lua</a>
</p>

> [!NOTE]
> 本项目是 **[itsPLK/ps5-webkit-autoloader](https://github.com/itsPLK/ps5-webkit-autoloader)** 的非官方简体中文汉化版本。安装界面、加载进度、状态提示、错误信息和全部项目文档已翻译为中文；代码逻辑、技术专名（WebKit、elfldr、ELF、Payload Manager、Wobkot、Relapse、AppCache 等）与格式说明符保持不变。英文原版文档见 [README.en.md](README.en.md)。
>
> - 中文版项目：https://github.com/liweili/ps5-webkit-autoloader-zh
> - 中文版下载：https://github.com/liweili/ps5-webkit-autoloader-zh/releases
> - 上游项目：https://github.com/itsPLK/ps5-webkit-autoloader

## 为什么选择 WebKit 自动加载器？

WebKit 漏洞利用通常依靠把 PS5 的 DNS 指向某个托管在互联网上的服务器来加载。这意味着你要信任那台服务器的运营者——一旦它宕机、被改动或消失，你的整套配置就会失效。

这个自动加载器采用了不同的方式：

- **完全离线，不依赖第三方 DNS。** 从 PC 上完成一次性安装后，所有内容都直接由你的 PS5 提供。没有任何外部服务会宕机或在背后被改动。
- **一次设置，之后一个主屏幕快捷方式即可。** 安装完成后，你不再需要 PC 或网络——只需从主屏幕启动 "WebKit Autoloader" 即可。
- **用你熟悉的方式加载载荷。** 漏洞利用链运行后，载荷的发送方式与 [Y2JB](https://github.com/itsPLK/ps5-y2jb-autoloader) / [BD-JB](https://github.com/itsPLK/ps5-bdjb-autoloader) / [Lua](https://github.com/itsPLK/ps5-lua-autoloader) 自动加载器一致——通过 **Payload Manager** 或自定义的 `autoload.txt`。

## 安装步骤

根据你是否已经破解，有两种安装自动加载器的方式。

### 已经破解了？直接加载安装器 ELF

1. 从 [Releases](https://github.com/liweili/ps5-webkit-autoloader-zh/releases) 页面下载 `webkit-autoloader-installer_vX.Y.Z.elf`。
2. 用 `elfldr` 将其发送到你的 PS5，或从 Payload Manager 中启动它。
3. 安装器会打开浏览器缓存自动加载器页面，在主屏幕创建 **WebKit Autoloader** 应用，然后退出。
4. **重启一次**，然后从主屏幕启动 **WebKit Autoloader**。

### 尚未破解

如果你还没有破解，首次设置需要在 PC 上本地托管漏洞利用程序：

1. 从 [Releases](https://github.com/liweili/ps5-webkit-autoloader-zh/releases) 下载 `webkit-autoloader-host.py`（或 `.exe`），并在与你 PS5 同一网络的 PC 上运行它。
2. 在 PS5 上，将网络的 DNS 服务器设置为你 PC 的 IP 地址。
3. 从**设置**中打开**用户指南**运行安装器，它会把 **WebKit Autoloader** 应用添加到你的主屏幕。
4. **重启一次**，然后从主屏幕启动 **WebKit Autoloader**。

## 使用方法

有两种配置载荷的方式：

### 🟢 方式一：Payload Manager

如果未找到 `autoload.txt` 配置文件，自动加载器会自动启动 **[Payload Manager](https://github.com/itsPLK/ps5-payload-manager)**——一个带网页界面的功能完整的 PS5 载荷管理器。你可以直接在浏览器中配置和发送载荷，无需手动设置配置文件或预先传输 ELF 文件。

只需运行自动加载器——如果没有任何配置，Payload Manager 会自动启动。

> **注意：** Payload Manager 也有自己的内置自动加载功能，可以配置开机自动加载载荷——全部通过其网页界面管理。这与下面描述的 `autoload.txt` 机制是相互独立的。

---

### ⚙️ 方式二：手动配置（`autoload.txt`）

如果你需要固定的自动化载荷链，可以手动配置载荷：

- 创建一个名为 `ps5_autoloader` 的目录。
- 在该目录中放入你的 `.elf` / `.bin` 文件，以及一个 `autoload.txt` 文件。
  - 在 `autoload.txt` 中，每行列出一个要加载的文件名。
  - 文件名区分大小写——请确保每个名称与文件完全一致。
  - 你可以添加类似 `!1000` 这样的行，让加载器在发送下一个载荷前等待 1000 毫秒。
- 将 `ps5_autoloader` 目录放在以下位置之一（优先级从高到低）：
  - U 盘根目录
  - 内置硬盘：`/data/ps5_autoloader`

> **注意：** 当找到 `autoload.txt` 配置时，**不会**自动启动 Payload Manager。如果你还想使用 Payload Manager，请把 `pldmgr.elf` 放入 `ps5_autoloader` 目录，并把它加入 `autoload.txt`。

## 更多信息

<Details>
<Summary><i>如何更新自动加载器？</i></Summary>

自动加载器的内容缓存在主机上，因此更新与首次安装完全相同。只需使用新的发布文件，按照**[安装步骤](#安装步骤)**操作即可。

最新的安装器载荷会为你重新创建主屏幕应用并刷新缓存页面。U 盘 / 内置存储上的载荷和 `autoload.txt` 不会被改动。
</Details>

<Details>
<Summary><i>如何使用自定义的 ELF 加载器？</i></Summary>

自动加载器使用一个定制版的 **elfldr**，它只接受来自 PS5 自身（localhost）的连接。这通过阻止网络上未授权设备向你的主机发送载荷，提高了安全性。

如果你想使用允许任意设备发送载荷的"普通" ELF 加载器，可以直接通过 **Payload Manager** 加载它。

或者，如果你使用手动配置文件（`autoload.txt`）：

1. 将你的自定义 ELF 加载器（例如 `elfldr.elf`）放入 `ps5_autoloader` 目录。
2. 在 `autoload.txt` 中加入 `elfldr.elf`。
3. **注意**：如果你在 `autoload.txt` 中紧接着 `elfldr.elf` 加载其他载荷，请在其后添加一条等待命令（例如 `!4000` 表示等待 4 秒），给新的 ELF 加载器留出启动并监听的时间，然后再发送后续载荷。

`autoload.txt` 示例：
```text
# 加载自定义 ELF 加载器
elfldr.elf
# 给它 4 秒启动时间（仅在还要发送其他载荷时需要）
!4000
# 发送其他载荷
etaHEN.elf
```
</Details>

---

## 给开发者

如果你想创建或测试自己的 WebKit 载荷，请查看本项目所基于的 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader)。它可以通过 9027 端口在网络上直接发送并运行 JavaScript 载荷。

使用 `./build_release.sh` 构建两个发布产物（需要 Docker）。模块化页面在所有支持的固件上使用 remote-loader 内置的 Wobkot userland 和 Relapse。`autoloader.js` 始终是第一个载荷并负责漏洞利用的分发；`autoload.js` 最后执行，在 Relapse 启动 elfldr 之后运行。运行 `make test` 执行本地检查，`make dev` 启动本地预览。详见 [ARCHITECTURE.md](ARCHITECTURE.md)。

### 汉化说明

中文版对所有面向用户的文本进行了翻译，具体包括：

- **文档**：README、架构说明、更新日志、捐赠页与 PC 主机说明（英文原版保留为 `*.en.md`）。
- **安装界面与加载界面**：状态提示、进度条文案、错误与修复对话框、按钮、页脚。
- **载荷日志与系统通知**：`payloads/*.js` 中的日志/错误信息、`src/*.c` 中 PS5 系统通知与运行日志。
- **测试断言**：同步更新了测试脚本中对中文文案的匹配，确保 `make test`（5 套测试）全部通过。

未改动的部分：产品名与技术专名（WebKit、elfldr、ELF、Payload Manager、Wobkot、Relapse、AppCache 等）、代码逻辑、格式说明符，以及来自 remote-loader 运行时、由 `app.js` 正则匹配的内部日志标记（正则已兼容中英文）。`make test` 需要先递归初始化子模块：`git submodule update --init --recursive`。

## 致谢

* **[ufm42](https://github.com/ufm42)** — [Wobkot](https://github.com/ufm42/wobkot)，活跃的 userland、ROP 与 Relapse 基础
* **[soniciso1](https://github.com/soniciso1)**、**[ntfargo](https://github.com/ntfargo)** 及贡献者 — [Relapse](https://github.com/soniciso1/relapse)
* **[john-tornblom](https://github.com/john-tornblom)** — [ps5-payload-sdk](https://github.com/ps5-payload-dev/sdk/) 与 [elfldr](https://github.com/ps5-payload-dev/elfldr)
* 运行时与工具链的致谢见 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader)。
* 以及所有为 PS5 自制游戏生态做出贡献的人。

中文汉化版本由 [liweili](https://github.com/liweili) 维护。

## 免责声明

本工具按"原样"提供，仅用于研究与开发目的。使用风险由你自行承担。开发者对因使用本软件造成的任何损坏、数据丢失或后果概不负责。

## 许可证

本项目采用 GPL-3.0 许可证。

## 捐赠

- [捐赠 PLK](DONATE.md)

## Star 历史

<a href="https://www.star-history.com/?repos=itsplk%2Fps5-webkit-autoloader&type=date&releases=&legend=bottom-right">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=itsplk/ps5-webkit-autoloader&type=date&theme=dark&legend=bottom-right" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=itsplk/ps5-webkit-autoloader&type=date&legend=bottom-right" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=itsplk/ps5-webkit-autoloader&type=date&legend=bottom-right" />
 </picture>
</a>
