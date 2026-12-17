# WebKit 自动加载器架构

本仓库会安装一个离线主屏幕应用，并打包由 `third_party/ps5-webkit-remote-loader` 构建的模块化 HTML 页面。Remote-loader 负责 WebKit、Wobkot 固件实现、原生调用 ROP、Relapse 以及载荷运行时，同时提供共享的原生安装器辅助函数和 SDK Docker 配方。本仓库通过 `include/installer_config.h` 为其提供应用名称、标题 ID、资源和日志前缀。Remote-loader 不依赖本仓库。安装器提供缓存进度条，无需用户干预即可自动缓存自动加载器页面。漏洞利用直接在模块化页面中运行，不使用 iframe，也不生成代码补丁。

> 本文为简体中文翻译，英文原版见 [ARCHITECTURE.en.md](ARCHITECTURE.en.md)。技术专名与命令保持不变。

## 运行时

`tools/build_modular_page.py` 会暂存模块化前端目录（`index.html`、`style.css`、`app.js`、`src/`、`vendor/wobkot/`、`offsets/`、`shared/`、`payloads/`，以及载荷 ELF）。

入口页面（`index.html`）很轻量（约 1.3 KB），而所有脚本、Wobkot 固件数据和二进制载荷都通过 HTML5 AppCache（`cache.appcache`）逐项预缓存，并通过标准相对 URL 请求。这样在 Wobkot 启动时 JavaScript 堆几乎是空的，避免在 PS5 上发生内存不足（OOM）崩溃。

自动加载器首先运行 `payloads/autoloader.js` 作为选择编排器：

1. `isElfldrRunning(api)` 通过本地回环 TCP 连接探测 `127.0.0.1:9021`。如果已有 ELF 加载器在监听连接，说明环境已处于活动状态：记录成功日志，跳过内核漏洞利用和自动加载，干净地退出。
2. `isJailbroken(api)` 探测进程是否已具有 root 权限（通过 `syscall(24)` 获取 `uid 0`）。如果已破解，则跳过内核漏洞利用和自动加载。
3. 如需漏洞利用，`selectExploit()` 在所有支持的固件上分发 Wobkot Relapse。
4. 编排器在运行内核漏洞利用前，预取 `payloads/relapse.js`、`payloads/autoload.js` 以及目标载荷 ELF。Wobkot 的延迟加载脚本和二进制文件是各自的 AppCache 条目。
5. 编排器通过 `await api.executePayload(exploitCode)` 执行 Relapse。它共享 Wobkot 的 userland 和屏幕日志，执行越狱补丁，并在 9021 端口启动 `elfldr`。
6. 随后编排器通过 `await api.executePayload(autoloadCode, [elfName, elfBytes])` 执行 `autoload.js`，把预取的 ELF 暂存到匿名内存，并通过本地回环端口 9021 将其流式发送给 `elfldr`。

安装与分发流程完全自动化：

1. 安装器页面加载。在所有支持的固件（3.00–13.60）上，无需用户干预或手动选择漏洞，立即开始缓存。
2. 仅当请求固件的版本不受支持时，服务器才不提供 `manifest="/cache.appcache"`，从而在 AppCache 启动前阻止它；受支持的固件会立即获得该属性。
3. 模块化文件被逐项下载到 AppCache 中。
4. 缓存完成后，页面检查 `__complete__` 标记并调用 `/install` 创建主屏幕快捷方式。
5. 之后从主屏幕启动时，指针页面（`/app/index.html`）检查缓存完整性，然后直接跳转到 `/app/<version>/index.html`。

服务器唯一的选择逻辑，就是逐请求决定是否在 `/index.html` 上包含 `manifest="/cache.appcache"` 属性。它不在内存或 C 变量中存储任何选择状态。

Wobkot 适配器会在运行 WebKit 前拒绝不受支持的固件。有效范围是 3.00–13.60。

## 构建

构建过程会暂存上游 remote-loader 源码，而不修改它们：

- `make page`：校验/下载依赖，然后把 remote-loader 的 Wobkot 运行时、Relapse 载荷、`autoloader.js`、`autoload.js` 和目标 ELF 暂存到 `build/autoloader/`。
- `make all`：暂存安装器页面、固定指针和生成的 HTML；生成压缩的 C 注册表和 AppCache 清单；用 PS5 SDK 编译 `installer.elf`。两个安装器都会编译 remote-loader 的 `installer/common` 源码；产品专属的主循环和 HTTP 路由保留在各自的仓库中。Docker 通过 remote-loader 的 Docker 配方提供 SDK 和 libmicrohttpd。
- `make host HOST_PAYLOAD=<installer.elf>`：构建携带该安装器的模块化设置页面，然后通过 remote-loader 的 `tools/build_host.py` 打包成 `webkit-autoloader-host.py`。在没有 SDK 的机器上构建主机版本时，请使用原生 `installer.elf` 目标之外的带版本号的 ELF 路径。
- `make dev`：在 localhost:8123 上提供生成的页面。
- `make clean`：删除生成的页面、注册表和无版本号的产物；保留 `build/deps/` 中已校验的下载文件以便离线重建。

`frontend/autoloader/style.css` 和 `app.js` 在自动加载器页面和 PC 设置页面上提供日志面板、进度条和状态页脚。脚本会将现有控制台移入面板，并观察其日志行以获取进度；它不会包裹漏洞利用或替换其 API。完成状态会等待队列汇总（包括载荷清理）。已有的 ELF 加载器会显示为"已在运行"，失败信息会保留在日志中。页面模板提供页脚的版本号和构建时间。AppCache 安装完成后不需要任何外部网络资源。

`tools/download_deps.sh` 下载固定版本的 itsPLK elfldr 和 unified-autoloader 发布产物，并缓存经过校验的摘要边车文件。kexp 是 remote-loader 附带的二进制文件。由于 remote-loader 将 Wobkot 作为自己的子模块，请递归初始化子模块：

```sh
git submodule update --init --recursive
```

`build_release.sh` 在 Docker、HTML/缓存生成和 PC 主机打包过程中统一固定 `BUILD_VERSION`，然后写出带版本号的 ELF/Python 产物。GitHub Actions 还会把 Python 主机程序打包成 Windows 可执行文件。

目标载荷 ELF 会被复制到模块化 AppCache 目录树中：离线页面使用 unified-autoloader，PC 设置主机使用安装器 ELF。

## 离线安装

安装器只在 `127.0.0.1:18181` 上提供服务。在所有支持的固件（3.00–13.60）上，缓存立即开始，无需手动选择提示。页面显示 AppCache 下载进度，并在缓存完成后（`cached`、`noupdate` 或 `updateready`）调用 `/install`。统一自动加载器页面（`index.html`）会被缓存。安装器在创建主屏幕快捷方式前会校验版本标记。缓存错误会让安装器保持运行，并提供一个需用户确认的 WebKit 数据清理选项；随后原生安装器会重新打开浏览器重试。

缓存布局如下：

```text
/index.html                  installer/cache entry
/logo.svg                    installer logo asset
/cache.appcache              generated manifest
/app/index.html              stable homescreen pointer
/app/<version>/index.html    unified autoloader page (orchestrator + exploit assets)
/app/<version>/__complete__  version marker, last in CACHE
```

指针在跳转前检查标记，然后跳转到 `/app/<version>/index.html`。不完整的缓存下载无法启动应用。HTTP 服务器原样提供模块化文件。仅当请求固件不受支持时，它才不提供安装器的 manifest 属性，从而在 AppCache 启动前阻止它。

`SIMULATE=1|2` 和 `tools/build_cache_corruption_test_elfs.sh` 可用于在真机上测试缓存损坏修复。

## 验证

`make test-native` 在 Linux 上（或在 SDK 容器内）运行 remote-loader 的通用原生辅助函数测试。PS5 服务被桩化，所有 `/user` 文件系统操作被重定向到临时目录。测试覆盖两种应用配置的安装与更新、嵌入资源、服务错误、通知、浏览器启动、前台用户清理、长日志截断和原始 DEFLATE。原生 ELF 编译仍使用 PS5 SDK。

`make test` 运行五套本地测试。`tools/test_modular_build.py` 校验干净的 Wobkot 暂存目录。`tools/test_elfldr_check.js` 校验本地回环探测和队列停止行为。`tools/test_autoload_payload.js` 覆盖最后一个载荷：ELF 暂存、移交给 elfldr、短套接字写入和清理。`tools/test_installer.js` 检查安装器的缓存事件、标记门控、裸加载时的立即自动缓存、错误处理、修复确认和指针重定向。`tools/test_selection_flow.js` 检查所有支持固件上是否立即开始自动缓存、不受支持固件是否被门控拒绝、指针是否路由到 `index.html`、`selectExploit()` 是否分发 Wobkot Relapse、`autoloader.js` 是否最先运行并拒绝在漏洞利用失败后执行最终的 `autoload.js` 移交，以及模块化 Wobkot 文件是否被暂存和缓存。`SIMULATE=1|2` 构建和 `tools/build_cache_corruption_test_elfs.sh` 覆盖缓存损坏修复。

这些测试都无法验证漏洞利用的可靠性；这需要在 PS5 真机上运行。
