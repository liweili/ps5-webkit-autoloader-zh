# 更新日志

本文件记录本项目所有值得关注的变更。英文原版见 [CHANGELOG.en.md](CHANGELOG.en.md)。

## [v0.9.0] - 2026-12-07

### 依赖
* 将 Wobkot 更新至 [`728f988`](https://github.com/ufm42/wobkot/tree/728f988)
  - Relapse 现在可完全离线工作。
* 将 [ps5-unified-autoloader](https://github.com/itsPLK/ps5-unified-autoloader) 更新至 v0.1.8
  - 包含内置的 [Payload Manager](https://github.com/itsPLK/ps5-payload-manager) v0.6.6
* 将 [ps5-elfldr](https://github.com/itsPLK/ps5-elfldr) 更新至 v0.28

### 变更
* 移除了 Poops 载荷；Wobkot Relapse 成为唯一的内核漏洞利用。

## [v0.8.4] - 2026-11-23

### 依赖
* 将 Wobkot 更新至 [`452046e`](https://github.com/ufm42/wobkot/tree/452046e)
  - 为固件 3.00、3.10、3.20、4.00、4.02、4.03、4.50 和 4.51 添加了 Relapse 支持。

这将支持的固件范围扩展至 **3.00–13.60**。

## [v0.8.3] - 2026-11-21

### 依赖
* 将 Wobkot 更新至 [`8abe4a9`](https://github.com/ufm42/wobkot/tree/8abe4a9)
  - 更新了固件 5.00、5.02、5.10、5.50、6.00、6.02 和 6.50 的偏移量。

## [v0.8.2] - 2026-11-20

* 修复了固件 5.xx 在漏洞利用前被 Wobkot 适配器拒绝的问题。

### 依赖
* 将 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader)
  更新至提交 [`073718c`](https://github.com/itsPLK/ps5-webkit-remote-loader/tree/073718c)（v0.3.1）。

## [v0.8.1] - 2026-11-20

### 依赖
* 将 Wobkot 更新至 [`38ad28e`](https://github.com/ufm42/wobkot/tree/38ad28e)
  - 为固件 5.00、5.02、5.10 和 5.50 添加了 Relapse 支持。
  - 更新了固件 6.00、6.02、13.40 和 13.60 的偏移量。

这将支持的固件范围扩展至 **5.00–13.60**。

## [v0.8.0] - 2026-11-20

* **迁移至 Wobkot**：现在使用 [ufm42 的 Wobkot](https://github.com/ufm42/wobkot)
  基础和 Relapse 实现作为首选漏洞利用，
  并在适当情况下自动使用 Poops 作为后备。
  这将支持的固件范围扩展至 **6.00–13.60**。

### 依赖
* 将 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader)
  更新至提交 `2c87626`。

## [v0.7.1] - 2026-11-08

* **修复 Poops 稳定性**：v0.7.0 中针对 Relapse 的稳定性修复意外影响到了 Poops，导致运行变慢、内核崩溃增多。
* **清理 Poops 日志**：Poops 现在显示更简洁、更少噪音的输出。

### 依赖
* 将 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader) 更新至 v0.2.2

## [v0.7.0] - 2026-11-06

本版本的绝大部分变更位于 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader)（本项目所基于的共享基础）中。主要变更：

* **将 Relapse 切换为 [notmaj0r](https://github.com/notmaj0r) 的 [Lua 实现](https://github.com/notmaj0r/remote_lua_loader)**：适配通过远程加载器新的 Lua 运行时（LuaK1t）运行
* **修复加载过程中的冻结/卡死**：解决了共享漏洞利用运行器中导致加载器中途卡住或冻结的几个原因。
* **模块化 AppCache 加载**：用暂存到 AppCache 中的模块化架构，取代了单体单文件 HTML 包（载荷以 base64 内联），大幅缩减了构建产物体积（`host.py` 约 11.9MB → 约 3.7MB，安装器 `.elf` 约 3.9MB → 约 2.1MB）。
* **自动选择漏洞利用**：根据固件版本和网络状态自动选择最佳漏洞利用：
  - **固件 > 12.00 且 <= 13.60**：Relapse（Poops 不支持 > 12.00）
  - **固件 == 9.05**：Poops（Relapse 不支持 9.05）
  - **活动网络连接**：Relapse
  - **离线（固件 <= 12.00）**：Poops（无需活动网络连接即可工作）

### 依赖
* 将 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader) 更新至 v0.2.0
* 将 [ps5-unified-autoloader](https://github.com/itsPLK/ps5-unified-autoloader) 更新至 v0.1.7

## [v0.6.2] - 2026-10-28

- 将 [ps5-unified-autoloader](https://github.com/itsPLK/ps5-unified-autoloader) 更新至 v0.1.6
  - 包含内置的 [Payload Manager](https://github.com/itsPLK/ps5-payload-manager) v0.6.3
- 将 [ps5-elfldr](https://github.com/itsPLK/ps5-elfldr) 更新至 v0.27
- 将 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader) 更新至 v0.1.2
  - 为固件 11.40 添加了 Relapse 支持（致谢：[@tidewell](https://github.com/tidewell)、[@notmaj0r](https://github.com/notmaj0r)）
## [v0.6.1] - 2026-10-08

* **9.05、11.40 和 11.60**：补充了缺失的偏移量以修复 Poops 支持。
  *（注：Relapse 在 9.05 和 11.40 上仍不受支持）*

## [v0.6.0] - 2026-10-07

### 统一架构与上游远程加载器基础
* **单一共享基础**：WebKit Autoloader 现在构建在 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader) 之上，统一了 Poops 和 Relapse 的 userland 漏洞利用运行器、ROP 原语和载荷管线。
* **开发者迭代与贡献**：希望试验、测试或改进 Poops 或 Relapse 的开发者，现在可以在 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader) 中通过网络（9027 端口）加载载荷轻松实现。在该仓库所做的任何改进都可以向上游贡献，直接惠及两个项目。

### 移除 umtx2（固件 <= 5.50）
* **移除了旧版 umtx2 支持**：本版本移除了通过 umtx2 对固件 1.00–5.50 的支持。该路径一直未获更新，并阻碍了开发和架构变更。
* **未来低固件支持**：如果 [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader) 加入了低固件支持，未来可能会重新加入。欢迎为新的统一基础贡献低固件支持！

### 漏洞利用与稳定性改进
* **Relapse 稳定性**：改进了 Relapse 漏洞利用链的稳定性与可靠性。

---
历史版本的更新日志，请参见 [GitHub Releases](https://github.com/itsPLK/ps5-webkit-autoloader/releases)。
