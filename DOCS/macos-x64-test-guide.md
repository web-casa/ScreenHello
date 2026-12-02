# macOS x86-64（PVE macOS 14 VM）DMG 测试指南与验收清单

本指南面向 **仅安装测试 DMG** 的 Intel x86-64 环境（特别是 **PVE 上的 macOS 14 x86-64 虚拟机**），无需在虚拟机内安装 Node.js、Rust 或 Xcode 工具链。构建来自公开仓库 `web-casa/ScreenHello` 的 [`.github/workflows/macos-x64-dmg.yml`](../.github/workflows/macos-x64-dmg.yml)。

历史 ARM64 测试交接参考 [macOS ARM64 测试 DMG（2026-09-17）](./macos-dmg-test-build-2026-09-17.md)；正式签名候选人工记录契约见 [跨平台桌面 Phase 16](./desktop-cross-platform-phase-16.md)。

---

## 1. 在公开仓库获取已签名公证的 x86-64 DMG

1. **触发构建**（任选其一）：
   - **手动触发**：打开公开仓库 `web-casa/ScreenHello` 的 `Actions → macOS x64 DMG`，在 `main` 分支点击 `Run workflow`，将 `confirm` 选为 `build-macos-x64-dmg`。
   - **测试分支推送**：将已审核的公开允许列表快照推送至 `build/macos-x64-dmg` 分支，自动执行构建。
2. **下载产物**：构建完成后，在工作流运行页面下载名为 `ScreenHello-macos-x64-<commit-sha>` 的 artifact ZIP 并解压。解压目录应包含：
   - `ScreenHello_<version>_x64.dmg`
   - `SHA256SUMS.txt`
   - `build-info.txt`（记录 `architecture=x86_64`、`minimumSystemVersion=11.0` 与 `gui-acceptance=not-run`）
   - `signature.txt` 与 `dmg-notarization.json`

---

## 2. 在 PVE macOS 14 VM 中完成零依赖验包

在 VM 内打开「终端（Terminal）」，先校验下载完整性，再运行零依赖检查脚本 [`scripts/verify-macos-x64-vm-bundle.sh`](../scripts/verify-macos-x64-vm-bundle.sh)（仅依赖 macOS 自带系统命令）：

```bash
# 1. 进入解压目录并核对 DMG 哈希
cd ~/Downloads/ScreenHello-macos-x64-*
shasum -a 256 -c SHA256SUMS.txt

# 2. 对挂载前的 DMG 执行零依赖完整性、架构与公证检查
bash /path/to/verify-macos-x64-vm-bundle.sh \
  --target ./ScreenHello_*_x64.dmg \
  --expected-version 1.1.2 \
  --out ./vm-bundle-check.json
```

> 若只验证安装后的应用（先确保已完全退出旧版进程，再挂载 DMG 并把 `ScreenHello.app` 拖入 `/Applications`）：
>
> ```bash
> bash /path/to/verify-macos-x64-vm-bundle.sh \
>   --target /Applications/ScreenHello.app \
>   --expected-version 1.1.2
> ```
>
> 若临时测试无签名候选包（如 `Desktop Release Gate` 产出的 `--no-sign` DMG），可附加 `--allow-unsigned` 跳过 Developer ID 与公证校验，并在首次打开时通过 Finder 右键「打开」放行。

脚本通过标准：
- `host.arch` 为 `x86_64`，`host.rosettaTranslated` 为 `false`，`host.version` 为 `14.x`（且 `>= 11.0`）；
- `target.minimumSystemVersion` 为 `11.0`（确保 `macos-15-intel` 产出的二进制兼容 macOS 14 VM）；
- `target.mainArchitectures` 与包内全部 Mach-O 文件均含 `x86_64`；
- `trust.codesign == "verified"`、`appStapled == "validated"`、`appGatekeeper == "accepted"`、`dmgGatekeeper == "accepted"`。

---

## 3. PVE macOS 14 VM 专属检查注意事项

1. **虚拟显卡渲染表现（WKWebView / 3D 透视 / 动图预览）**：
   - PVE 虚拟机通常使用虚拟显示适配器，缺少物理机完整的 Metal 加速。重点观察首次打开窗口是否白屏、拖放图片与切换暗/亮主题是否正常、**3D 透视**与**微动画实时预览**是否存在掉帧、花屏或空白画布。
2. **宿主 / VNC 热键冲突**：
   - 全局截屏快捷键可能被 PVE 控制台或宿主机提前拦截；若遇到无响应，请同时核对菜单栏托盘图标点击与菜单入口是否可稳定触发。
3. **缩放与分辨率边界**：
   - 建议分别在 `1x` 标准分辨率和开启 macOS HiDPI 缩放（或外接虚拟显示器）下检查窗口尺寸限制（最小 `960×640`）、菜单/弹窗定位与导出像素尺寸。

---

## 4. 实机功能与系统边界验收清单

请逐项在 PVE macOS 14 x86-64 VM 中实测并记录结果（`passed` / `failed` / `blocked`）：

| 编号 | 验收项 | 操作要点与通过标准 |
| --- | --- | --- |
| `X64-01` | 安装、Gatekeeper 与启动 | 挂载 DMG 拖入 `/Applications`；双击启动无未知开发者拦截，窗口内容正常渲染、无白屏或 CSP 阻断 |
| `X64-02` | 单实例保护 | 应用运行中再次双击 `/Applications/ScreenHello.app` 或通过 Launchpad 打开，应唤醒已有主窗口而非起双进程 |
| `X64-03` | 导入、粘贴与本地文件对话框 | 测试欢迎页「选择图片」、拖放图片、`Cmd+V` 剪贴板粘贴图片、内置示例加载；系统打开对话框取消时不报错 |
| `X64-04` | 代码卡片、文本卡片、模板与 3D 透视 | 创建代码卡片与文本卡片并二次编辑；应用一套场景模板；开启 3D 透视旋转后导出，确认无黑屏或偏移 |
| `X64-05` | 屏幕录制 TCC 权限（拒绝 → 授权） | 首次点击屏幕捕获弹窗，在系统提示中先点「拒绝」：应给出清晰错误提示且不崩溃；随后在「系统设置 → 隐私与安全性 → 录屏与系统录音」开启 ScreenHello 并重启应用，再次验证正常授权 |
| `X64-06` | `xcap`（CoreGraphics）屏幕/窗口/区域截图 | 验证主屏截图、单窗口截图、框选区域截图，以及窗口最小化/隐藏后截屏并自动恢复主窗口 |
| `X64-07` | 剪贴板复制与多格式原生保存 | 验证「复制 PNG」后可粘贴至系统「预览」；分别导出保存 `.png`、`.jpg`、`.webp`、`.avif`（1x/2x/3x 与压缩预览）及微动画 `.gif` / `.webm`（如 WebM 受平台检测支持），校验扩展名自动补全与文件可读 |
| `X64-08` | `.screenhello` 项目与退出保存保护 | 保存并重新打开 `.screenhello` 项目；修改画布内容后分别测试点击窗口红点关闭、`Cmd+Q`、托盘退出，确认弹出保存/不保存/取消确认框；点「取消」保留在编辑器，保存弹窗点取消亦不退出 |
| `X64-09` | 覆盖升级与本地数据保留 | 完全退出后安装同包或新版 `.app` 覆盖 `/Applications/ScreenHello.app`，重启确认自动草稿、最近项目和风格预设仍完整保留 |

---

## 5. 脱敏验收记录模板

完成测试后，可按下表汇总结果（切勿写入本机用户名、个人文件路径或隐私图片内容）：

```markdown
### macOS x86-64（PVE macOS 14 VM）验收记录
- **测试日期**：YYYY-MM-DD
- **构建来源**：Run URL / Commit SHA（40 位）
- **DMG SHA-256**：`<64 位小写 hex>`
- **VM 环境**：macOS `14.x (Build ...)` / `x86_64` / `rosettaTranslated=false` / CPU `<型号>` / 内存 `<GB>`
- **验包脚本结论**：`verify-macos-x64-vm-bundle.sh` 输出 `status=passed`（`LSMinimumSystemVersion=11.0`，`machoFileCount=...`）
- **逐项结果**：
  - `X64-01` 安装与启动：passed / failed（备注）
  - `X64-02` 单实例：passed / failed
  - `X64-03` 导入与粘贴：passed / failed
  - `X64-04` 卡片/模板/3D：passed / failed
  - `X64-05` TCC 权限拒绝与授权：passed / failed
  - `X64-06` 屏幕/窗口/区域截图：passed / failed
  - `X64-07` 剪贴板与多格式导出：passed / failed
  - `X64-08` 项目与退出 guard：passed / failed
  - `X64-09` 覆盖升级与数据保留：passed / failed
- **遗留问题与截图/日志摘要**：无 / 简述现象
```
