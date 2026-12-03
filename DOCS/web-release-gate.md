# Web Release Gate

> 更新日期：2026-09-05。Phase 8.5 第七候选 `76035d8004d556771ce327e234811cee94313917` 的技术 Gate 已通过：公共 CI `33867398243` attempt 2、四浏览器矩阵 `33867740923` 和同 SHA schema v2 汇总均通过。此前第六轮 HOLD 已关闭；Draft PR #5 尚未合并，未正式发布。后续源码（包括桌面阶段及保存/多实例修复）不得自动继承该 SHA 的最低浏览器通过结论。

## 0. Phase 8.5 候选历史与最终通过证据

最终第七候选的 [公共 CI](https://github.com/web-casa/ScreenHello/actions/runs/33867398243) 与 [Chrome/Edge/Firefox/Safari 矩阵](https://github.com/web-casa/ScreenHello/actions/runs/33867740923) 均已通过。下列逐轮记录保留排障经过，不是当前待执行任务；其中本地数字属于各自采集时点，当前工程摘要见 [质量基线](./quality-baseline.md)。

- 当前 Chromium/Firefox/WebKit 97 passed / 20 expected skipped，production release 9/9，PWA 5/5，26 files / 188 unit tests，以及 library consumer dev/preview 均通过；新增用例覆盖完成导出并卸载 Drawer 后由桌面缩到移动宽度。
- 390/430/768/1024/1440 深浅主题 10 组为 0 axe violation、0 页面/顶栏横向溢出、0 外网请求、0 page error；390/430 没有小于 44 px 的可见目标，代表截图已人工复核。
- 终审修复了关闭态 ColorPicker 悬空 `aria-controls`、toolbar/file input 语义，以及真正 `role=tab` 节点只有 28×22 px 的移动触控问题。
- minimum-browser evidence 升为 schema v2：四份同 SHA 证据必须额外包含小于等于 640 px 的实际 viewport、三项顶栏动作、四菜单、标注/缩放入口、最小 44 px 目标与无横向溢出。
- digest-pinned Chrome 111 和 Edge 111 的本地仿真增强 smoke 已通过，但审计器会拒绝这种执行环境；它们只证明脚本可运行，不是正式证据。
- 首轮公开候选 `f021abcc...` 的原生矩阵证明 Chrome 111 / Edge 111 通过，并暴露 minimum-browser runner 的跨浏览器时序缺口：下载记录可能早于导出 Drawer 完全关闭。第一修复让 runner 等待 dialog 隐藏，并增强空 WebDriver message 与原始宽度诊断；未降低移动验收标准。
- 第二候选 `ea16da1...` 的 dependency audit 已恢复并通过；matrix 仍为 Chrome/Edge 2/4。Firefox 128.0.3 明确记录 `document clientWidth=450 / scrollWidth=1280`、`topbar=450/450`，SafariDriver 再次确认下一轮顶部导出点击被仍在退出的遮罩拦截。因此第三候选将同步点收紧为 `.shoteasy-export-drawer` 节点彻底卸载，并在失败时枚举实际越界元素。
- 第二候选 public CI 的唯一失败是 Firefox axe 扫描 Ant Design menu/Drawer 入场中间帧，取样到 3.58～3.67 的瞬时对比度。第三候选在弹层可见后等待有限 Web Animations 全部结束并跨两个 animation frame，再执行完整 WCAG A/AA 扫描；没有关闭 contrast 规则、增加固定 sleep 或改变产品色板。
- 第三候选 `a03bb3b...` 的 Chrome 111、Edge 111 和 Safari 26.6 / macOS 14.8.9 已通过；Firefox 128.0.3 在 AVIF 后等待 20 秒仍未卸载 Drawer。已安装的 `@rc-component/drawer@1.4.2` 源码表明 `destroyOnHidden` 依赖 CSSMotion 关闭回调；应用现改为由自有 `open` 状态直接条件挂载/卸载导出 Drawer，避免旧 Firefox 的第三方动画回调永久留下隐藏节点。
- 同类 review 也修复了帮助 Modal 的关闭焦点所有权：HelpCenter 由自有 `topic` 状态条件挂载，关闭后显式归还原触发器，不再只依赖第三方 `afterOpenChange(false)`。WebKit CI 模式的首屏/菜单两种入口连续 10 次通过。
- 第四候选 `c4f6ba8...` 的 Chrome 111、Edge 111、Safari 26.6 / macOS 14.8.9 通过；Firefox 128.0.3 已完成四格式并成功卸载 Drawer，但导出按钮的 AntD Tooltip 停在 `leave-start` 和原桌面坐标，把 450 px 文档撑回 1280 px。该有文字按钮现改用原生 `title` 并保留稳定 `aria-label`，从结构上移除这个不必要的 portal；没有隐藏 overflow 或放宽移动断言。
- 第五候选 `fb3a705...` 的 Chrome 111、Edge 111、Safari 26.5 / macOS 14 通过；Firefox 128.0.3 已消除横向溢出并把移动菜单实际打开，失败只发生在 runner 对 opacity/transform 的固定文本等值等待，旧证据未记录最后的 computed value，因此不进一步猜测具体字符串。稳定态现改为要求弹层可见、opacity 到位、没有 running/pending Web Animation，并连续两次采样成立；失败报告同时记录最终视觉/动画状态。菜单分区、44 px 目标和无溢出断言保持不变。
- 第六候选 `263caec...` 的 Chrome 111、Edge 111、Safari 26.5 / macOS 14 通过；Firefox 128.0.3 证据显示菜单 wrapper 没有活动 animation，却稳定停在 `opacity=.7 / translateY=635.7px`。因此这不是 runner 文本比较问题，而是移动 Drawer 的真实兼容故障；第七修复不再依赖该 CSSMotion 入场状态机。
- 移动应用菜单和标注 Sheet 现在由应用 `open` 状态条件挂载，使用 Ant Design 公开的 `motion`/`maskMotion` 接口禁用动画，并在关闭时直接卸载和归还焦点。移动缩放 Dropdown 也使用公开的受控 `open`、`destroyOnHidden`、`transitionName` 完成无动画关闭；菜单/命令/44 px/无溢出标准不变。当前三引擎移动专项 15/15 和本地精确 Firefox 128.0.3 amd64 仿真完整 smoke 已通过。
- review 同时复现 WebKit 对快速入门 Modal 的第二次关闭 click 偶发丢失；条件卸载无法处理“入场动画中的命中区域移动”。快速入门和数据替换确认这两个关键 Modal 现使用公开 `transitionName` / `maskTransitionName` 禁用装饰动画，测试冻结实际 dialog transform；WebKit 零 retry 连续 10 轮共 20/20 通过。

公开仓 `main` 仍是 Phase 7 的 `4d318fa9ea8961faf148d22720458b7e8b4af7eb`；Phase 8.5 候选位于 Draft PR #5 的 `phase-8.5-web-ux` 分支。第七修复已完成同 SHA CI、四浏览器复跑和下载后 schema v2 汇总，未混用前六轮单项成功证据。技术通过、合并 main 与创建正式发布是不同状态。

## 1. 判定规则

ScreenHello 的 Web Release Gate 采用 fail-closed：四个最低浏览器目标、当前引擎回归、构建/许可/体积门、核心用户链路、本地优先、移动 Web 与可访问性必须同时有证据。缺文件、版本不精确、候选提交不一致、移动证据不完整、非可信执行环境或把 Playwright WebKit 当成 Safari，都会判定失败。

最低支持范围仍为 Chrome 111+、Edge 111+、Firefox 128+、Safari 16.4+。Chrome/Edge/Firefox 使用返回的 WebDriver capabilities 核对真实浏览器名和完整版本；Safari 接受 Apple 设备、可信浏览器云或用户确认的 GitHub `macos-14` 原生 Safari，并记录 runner、平台与实际版本。`macos-14` 采用“实际 Safari 版本不低于 16.4”的策略，不伪称精确重放 Safari 16.4。四份证据必须对应同一个 40 位 Git commit SHA。

## 2. 已通过的本地工程证据

- Node 24 的当前 Chromium/Firefox/WebKit production release suite 为 9/9：项目/预设保存、PNG/JPG/WebP/AVIF 单图签名、批量 ZIP、request 级同源与私有标记审计、无 page error、编辑器稳定状态 WCAG 2 A/AA 与 2.1 A/AA、键盘入口、reduced-motion，以及 Canvas 无 WebP 编码时的同源本地回退。
- Phase 7.5 复审发现并修复 CI 漏项：持续集成现在会执行 ignored-builds、low audit、第三方许可、PWA 静态审计、production PWA 回归、library PWA 边界和当前 release suite。
- 已修复实际产品问题：可见 slider/颜色触发器缺少可读名称、暗色文本对比不足、reduced-motion 没有真正生效，以及 PWA 错误卡遮挡批量 ZIP 操作。
- 现有 Phase 1～7.5 回归继续覆盖项目/预设 v1/v2、草稿/最近项目、双实例、clean tarball consumer、导出 golden/取消/失败、内存/性能预算、PWA 离线与 library 无 Service Worker 副作用。
- 本轮最终本地门禁为 frozen strict-peer install、low audit 无已知漏洞、许可证文本一致、23 files / 152 unit、release 9/9、consumer dev/production 各 1/1、PWA 与 library 边界通过。根路径 PWA precache 为 41 项 / 2,782,893 B；library 77 文件没有 PWA artifact/runtime marker。当前 Web entry 为 790,411 B / gzip 249,815 B，library package entry 为 281,016 B / gzip 75,587 B。
- Safari 26.5 的 Canvas 请求 `image/webp` 时实际返回 `image/png`。ScreenHello 现在只在该能力探测失败时按需加载同源 WebP Worker/WASM，校验 RIFF/WEBP 后下载；281,261 B 的 WebP WASM 不进入 PWA precache，原生支持 WebP 编码的浏览器继续走原路径。
- 首次公开前的隔离候选完整 CI 已通过，覆盖依赖/许可、typecheck、lint、unit、当前三引擎 E2E、Web/PWA、release、library、consumer 和体积门。正式公共仓必须从自身 clean checkout 重跑；私有测试仓记录不作为长期公开证据链接。
- 2048² AVIF 连续 6 次 production 基准未线性累积：Chromium/Firefox/WebKit 峰值增量分别为 360.5/25.2/326.1 MiB，后五次约 0.47～0.49 秒、8.05～8.41 秒、0.51～0.54 秒。

这些本地结果与下一节的真实浏览器矩阵是两层独立证据；Playwright WebKit 本身仍不被当作 Safari。

## 3. Phase 7.6 历史最低浏览器证据

| 目标 | 可信执行环境 | 实测版本 | 当前状态 |
| --- | --- | --- | --- |
| Chrome 111 | GitHub `ubuntu-24.04` 原生 amd64 + digest-pinned Selenium | 111.0.5563.146 | 通过 |
| Edge 111 | GitHub `ubuntu-24.04` 原生 amd64 + digest-pinned Selenium | 111.0.1661.62 (`msedge`) | 通过 |
| Firefox 128 | GitHub `ubuntu-24.04` 原生 amd64 + digest-pinned Selenium | 128.0.3 | 通过 |
| Safari 16.4+ | GitHub `macos-14` + 系统 SafariDriver | Safari 26.5 / macOS 14 | 通过用户确认的 hosted-current 验收；未精确重放 16.4 |

候选提交 `35e3fdeb47c27d806e15411e5c0637c2607a13ca` 的四份 schema v1 历史证据均通过导入、编辑、撤销/重做、PNG/JPEG/WebP/AVIF 签名、MIME、非空输出及同源请求检查，汇总审计 `failures` 为空。Safari 会话第一次尝试即成功；其原生 WebP 探测明确记录 `observedMimeType: image/png`，最终软件回退输出 `image/webp`。它没有 Phase 8.5 移动检查，因此不能作为当前候选证据。

首次公开前通过的 browser matrix 同时执行三个原生 amd64 目标和 `macos-14` Safari。正式公共候选仍须运行仓库内同一 workflow 并保留公开 run/evidence。精确 Safari 16.4 仍是未覆盖的历史下界风险；当前接受的是 `macos-14` hosted-current Safari，不应改写成“已精确验证 16.4”。

## 4. 可访问性修复状态

复审确认 Ant Design 6.6.2 没有为颜色弹层内部 slider/input 提供公开的可读名称接口，项目旧默认值还把不透明 alpha 错写成 `100`。ScreenHello 现在通过公开 `panelRender` 保留 AntD 的触发器、Popover 和定位逻辑，只替换为自有的原生 color/text/range 面板；旧值在 ProjectDocument 恢复入口和 OptionStore 写入入口统一迁移为合法 alpha `1`。

默认与自定义触发器均声明 dialog 关系；Enter/Space 可打开，打开后焦点进入原生颜色控件，HEX/alpha 修改保持既有 TinyColor 回调契约，Escape 关闭并返回触发器。当前 Chromium/Firefox/WebKit 在弹层打开状态的 axe WCAG 2 A/AA 与 2.1 A/AA 扫描均为零违规，且测试明确断言 alpha 为 `100%` 而非 `10000%`。修复没有使用 axe exclusion，也没有修改 AntD 私有 DOM。

axe 的 `incomplete` 项仍需人工复核；自动扫描不能替代完整的屏幕阅读器、焦点顺序和 Safari/VoiceOver 检查。

## 5. 复现与合并证据

当前引擎 production gate：

```bash
pnpm build
pnpm test:release:current
```

单个最低浏览器 WebDriver 会话：

```bash
SELENIUM_REMOTE_URL=http://127.0.0.1:4444 \
SCREENHELLO_BROWSER_TARGET=chrome-111 \
SCREENHELLO_RELEASE_BASE_URL=http://host.docker.internal:4197 \
SCREENHELLO_BROWSER_SOURCE='<pinned image or trusted provider>' \
SCREENHELLO_BROWSER_EXECUTION=native-amd64 \
SCREENHELLO_RELEASE_CANDIDATE='<40-character commit SHA>' \
pnpm test:release:minimum-browser
```

GitHub hosted Safari 验收通过手工 workflow 执行：

```bash
gh workflow run web-release-browser-matrix.yml --ref '<release-candidate branch or tag>'
```

workflow 原先在 `macos-14` 上运行，因 GitHub 于 2026-11 退役 `macos-14` 镜像，当前 workflow 与 `config/browser-release-matrix.json` 已迁移至 `macos-15` 执行系统 `safaridriver --enable`，由 Selenium 连接本机 Safari；不需要云凭据。矩阵或锁文件更新后，旧 SHA 历史证据自动失效，新候选须重新采集。若未来需要恢复精确 Safari 16.4 验收，应另外使用可固定该版本的 Apple 设备或可信浏览器云，并继续通过环境变量注入凭据，不能写入仓库。

收集同一候选提交的四个 JSON 后执行：

```bash
SCREENHELLO_RELEASE_CANDIDATE='<same 40-character commit SHA>' pnpm audit:release:browsers
```

证据默认写入忽略提交的 `artifacts/release/browser-matrix/`。provider options 只从环境读取，报告只记录 capability key，不记录其值；runner 还会从 source、错误和浏览器日志中清除 WebDriver endpoint 及已识别的 username/password/access-key/token/secret。当前审计器只接受 schema v2，并会拒绝失败记录、错误版本/MIME、移动 Web 字段不完整、非可信架构、非固定原生镜像、候选提交不一致、缺失 Safari 环境说明以及任何标记为 Playwright WebKit 的 Safari 结果。

## 6. 历史结论与当前边界

在用户接受 `macos-14` hosted-current Safari 作为 Apple 验收环境后，候选提交 `35e3fdeb47c27d806e15411e5c0637c2607a13ca` 的四浏览器证据和 fail-closed 汇总审计均通过，因此 Phase 7.6 与整个 Phase 7 已 complete。

Phase 8.5 指定候选的本地、公共 CI 与 schema v2 浏览器矩阵均已 GO；不能将第六轮 HOLD 写成最终状态，也不能把旧 SHA 的 GO 套到后续修改。当前没有正式 main 合并、tag/Release、Web 部署或 npm 发布；后续候选需要自己的验收记录及相应外部动作授权。

本结论不自动授权 deploy、npm publish、正式公开仓库晋级、桌面版或 Chrome/Edge 扩展，也不把 Safari 26.5 结果夸大为精确 Safari 16.4 证据。下一阶段应在新的 Phase 8 启动指令和范围 review 后进行。

## 7. 依据

- [Playwright 浏览器说明](https://playwright.dev/docs/browsers)：区分 bundled browser 与 branded browser / Safari。
- [Selenium Docker 官方文档](https://github.com/SeleniumHQ/docker-selenium)：镜像、架构和 ARM64 模拟限制。
- [BrowserStack Selenium 浏览器版本选择](https://www.browserstack.com/docs/automate/selenium/select-browsers-and-devices)：可信云执行时应显式指定浏览器、版本与平台。
- [Apple：在 macOS 启用 WebDriver](https://developer.apple.com/documentation/safari-developer-tools/macos-enabling-webdriver)：系统 SafariDriver 启用方式。
- [GitHub Actions macOS 14 镜像](https://github.com/actions/runner-images/blob/main/images/macos/macos-14-Readme.md)：hosted runner 的当前软件清单。
