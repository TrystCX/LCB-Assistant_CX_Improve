# LCB Assistant · 二次优化改进版

《明日方舟》“沉沦者的黑流树海”（老缠杯￥4）独立桌面追猎辅助工具。

> **二开与归属说明**
> 本项目基于原作者 **[u2003渔歌](https://space.bilibili.com/452365753)** 的开源项目 **[u2003yuge/LCBAssistant](https://gitcode.com/u2003yuge/LCBAssistant)** 进行界面重塑、交互优化、干员扩展体系搭建与分发体积瘦身。
> 如有本改版的使用问题或建议，请前往 **[GitHub Issues](https://github.com/TrystCX/LCB-Assistant_CX_Improve/issues)** 反馈（请勿向原版反馈通道提交二开版问题）。

---

## 下载与快速开始

前往 **[GitHub Releases 最新版本](https://github.com/TrystCX/LCB-Assistant_CX_Improve/releases/latest)** 按需下载以下压缩包：

| 分发包名称 | 适用人群 / 内容说明 | 使用方式 |
| :--- | :--- | :--- |
| **`LCB-Assistant-v*-cx-win-x64.zip`** | **主程序开箱即用包（必下）**。包含桌面主程序（内置 4 位精简干员）及配套快捷抓取脚本 `一键抓取角色素材包.bat`、`待抓取干员名单.txt` | 解压到任意英文或中文路径，双击 `win-unpacked\LCB Assistant.exe` 启动 |
| **`LCB-Operator-Packs-Builtin16.zip`** | **可选资源包**：原版其余 16 位已预描边干员 `.zip` 合集（约 88.8 MB） | 解压后在游戏内 `角色 → + 导入新角色…` 多选 `.zip` 秒级导入 |
| **`LCB-Operator-Fetcher-Standalone.zip`** | **可选工具包**：零 Node/开发环境依赖的独立 PRTS 干员抓取器（内置便携 Node 与 FFmpeg，可单独分享给朋友） | 解压后双击 `一键抓取角色素材包.bat`，按提示输入干员名即可生成 `.zip` |

> **国内网盘镜像（可选补充）**
> 若 GitHub Releases 下载较慢，可在 [Releases 页面](https://github.com/TrystCX/LCB-Assistant_CX_Improve/releases/latest) 查看同步附带的国内网盘备用链接，下载后可对照 `SHA256SUMS.txt` 校验文件完整性。

> **Windows SmartScreen 安全提示说明**
> 本分发包未购买商业代码签名证书。首次运行 `LCB Assistant.exe` 若弹出“Windows 已保护你的电脑”，点击 **「更多信息」→「仍要运行」** 即可正常启动。

---

## 相对原版的主要改进

### 1. 莱茵生命双态界面重构
- **双态主题切换**：支持深色夜间观测台（`rhine`）与日间实验纸基档案室（`rhine-archival`）一键切换，主地图舞台保持深空观测窗基底。
- **视觉与布局细节**：空气感毛玻璃顶栏、莱茵断裂 `∞` 徽标（点击左上角徽标可一键保存并返回存档主菜单）、流动贝塞尔曲线背景、游标卡尺楼层切换器、涂黑解密动效。
- **滚动条与溢出修复**：统一 4px 莱茵细滚动条，消除左右侧栏与「最近动态」横向溢出。

### 2. 交互与追猎体验优化
- **快捷同步与全局撤销**：同步工作台支持剪贴板导入与 `Ctrl+V` 直接粘贴并自动关闭；顶栏支持切换「快捷粘贴 / 快捷同步窗口」模式；全局支持 `Ctrl+Z` 撤销上一步。
- **追猎触发高亮动效**：触发追猎后持续循环播放扫屏、暗角脉冲、居中斜纹横幅与锁定十字提示，点击提示栏右侧 `×` 可一并关闭，支持 `Ctrl+Z` 撤销后重新触发。
- **角色卡片与右键管理**：单一入口打开图文卡片选择弹窗（含头像与皮肤芯片）；支持右键菜单快速切换、设为默认角色或删除用户导入角色（自动清理孤立 `.webm`，内置角色受保护不可删除）。
- **稳定性修复**：修复 2 层及以上节点切换瞬移、后台最小化进程无法唤出主窗口以及部分干员跨步动画缺失问题。

### 3. `.zip` 干员素材包与 PRTS Spine 3.8 离线一键抓取体系
- **秒级多选导入**：内置纯 Node 零依赖 ZIP 解析器（UTF-8/GBK 兼容与 Zip Slip 防护），预描边 `.zip` 素材包（`pack-meta.json` 含 `outlined: true`）跳过重编码直接入库并精确分类。
- **游戏内 & 命令行双模式抓取**：修复版离线 Spine 3.8 渲染引擎驱动游戏内「在线抓取干员」及命令行 `--fetch-operators`，支持多轮循环抓取不闪退。

### 4. 分发体积大幅瘦身
- 打包体积由 `1,119.1 MB` 精简至 `792.5 MB`（`app.asar` 由 `486.5 MB` 降至 `200.5 MB`）：
  - 追猎背景音频转码为 Ogg Vorbis（`.ogg`）；
  - 主程序内置精简保留 4 位干员，其余 16 位拆分为可选预描边 `.zip` 包；
  - 404 个敌人 `.webm` 执行透明通道保护下的轻量化 VP9 重编码；
  - 构建阶段裁剪冗余 `.map` 及非中/英语言包（仅保留 `zh-CN.pak` 与 `en-US.pak`）。

### 5. 新增追猎者 AMa-10 与全 BOSS 智能移动重设计
- **新增 A-17 追猎者 `AMa-10`**：先手移动，13 格信号维系区（含自身）连续 2 回合脱离即触发追猎；采用 4 层 Alpha-Beta 追逃博弈与 Voronoi 领地评估，支持脱离计数 `1/2` 时的断联绝杀、AP 牵引、空地连穿防突脸与曲折密道双向博弈。
- **统一战术博弈内核（`hunters/tactical-ai.mjs`）**：结合玩家剩余行动力（AP）与空地连穿规则预判动向——低 AP 抢截「险路尽头 / 险路小径」前咽喉，高 AP 封锁战斗与商店资源集群；双向利用曲折密道捷径，严格走满步数预算并允许绕路/横跳堵门，不透视隐藏地雷并服从「本能的召唤」诱饵。
- **分族机制猎杀专精升级**：特雷西斯抢同行同列斩杀、伊莎玛拉变身后 20 格攻击圈抄近路、寒灾封咽喉画牢笼、剧团喉舌丝线方向与实际走位同源并逼断合法退路、双王 2 回合炮击联动、多单位（双子骑士 / 三侠客 / 裹骸死士 / 6 层三猎犬 / 机械之心）分工合围、最后的骑士精确马步图搜索、木裂直线枢纽前瞻与加工品多步战术规划，同时完整保留纯随机 / 静止 / 纯镜像 BOSS 的原机制。

---

## 干员导入与在线抓取速查

- **游戏内导入**：点击顶栏 `角色` → 左下角 `+ 导入新角色…` → 批量选择 `.zip` 或动画文件 → 开始处理。
- **在线抓取语法**（游戏内「在线抓取干员」与独立抓取脚本通用）：
  - `银灰`：抓取原皮
  - `银灰:约克的寒风`：按关键词匹配指定皮肤
  - `银灰:?`：仅列出该干员全部可用皮肤，不下载
  - `银灰:all`：一次性抓取并打包该干员全部皮肤

---

## 常见问题（FAQ）

1. **窗口识别异常 / 识别不到节点怎么办？**
   - 识别准确率高度依赖游戏窗口清晰度，请尽量保持《明日方舟》模拟器或桌面窗口清晰、无明显缩放模糊或遮挡。
2. **启动时报“Windows 已保护你的电脑”安全警告？**
   - 因未购买商业代码签名证书触发 SmartScreen 常规拦截，点击「更多信息」→「仍要运行」即可。
3. **遇到 Bug 或功能建议如何反馈？**
   - 请附带复现步骤与截图到本仓库的 **[GitHub Issues](https://github.com/TrystCX/LCB-Assistant_CX_Improve/issues)** 提交反馈。

---

## 本地开发与打包说明

```powershell
# 1. 安装依赖（需 Node.js 环境）
npm install

# 2. 启动桌面开发模式
npm start

# 3. 运行追猎 AI 与角色素材包导入测试
node --test tests/test_boss_tactical_ai.mjs tests/test_ama10_hunter.mjs
node --test tests/test_operator_zip_import.mjs
```

### 打包注意事项（必读）
打包 Windows 免安装目录版时，**必须显式传入 `--config electron-builder.config.cjs`**，不可直接省略 `--config`（否则会读取 `package.json` 中的旧配置并丢失部分运行模块及语言包裁剪）：

```powershell
& ".\node_modules\.bin\electron-builder.cmd" --config electron-builder.config.cjs --win --x64 --dir "--config.directories.output=..\LCBAssistant-EXE" "--config.win.signAndEditExecutable=false"
```

也可以直接运行上级分发目录中的 `LCBAssistant-EXE\一键重新打包.bat`，脚本会自动完成语法预检、配置指定与 `app.asar` 核心文件校验。

---

## 项目文档

- [维护者索引](docs/README.md)：按任务定位源文件、规则文档和测试。
- [系统架构](docs/ARCHITECTURE.md)：运行链、状态流、层间边界与打包资源规则。
- [项目上下文](docs/PROJECT_CONTEXT.md)：功能边界、地图数据、追猎协议和参考资料分析。
- [设计计划](docs/PROJECT_PLAN.md)：技术分层、里程碑和后续路线。
- [更新记录](docs/CHANGELOG.md)：版本变更、验证结果和发行状态。
- [参考仓库学习记录](docs/REFERENCE_REPOS.md)：外部项目的用途、对比和复用边界。
- [追猎者模块指南](docs/HUNTER_MODULES.md)：追猎者接口、动画阶段和新增规则流程。
- [玩家反制道具](docs/PLAYER_COUNTERMEASURES.md)：抽取、库存、回合结算和代码入口。
- [项目目录说明](docs/PROJECT_STRUCTURE.md)：各文件夹、配置、识别链路和测试入口。

---

## 版权声明与致谢

- 本项目仅供《明日方舟》玩家学习交流与非盈利游戏辅助使用；所有游戏角色、立绘、Spine 动画、音效等相关美术与设定资源版权均归 **上海鹰角网络科技有限公司** 所有。
- 本仓库沿用原版仓库的 `UNLICENSED` 授权状态（未新增额外开源许可证）。
- 感谢原作者与以下公开资料及开源项目提供的实现基础与参考：
  - **[u2003渔歌 / LCBAssistant](https://gitcode.com/u2003yuge/LCBAssistant)**（原项目作者，B站：[u2003渔歌](https://space.bilibili.com/452365753)）
  - [PRTS Wiki](https://prts.wiki/w/首页) & [沉沦者的黑流树海](https://prts.wiki/w/沉沦者的黑流树海)
  - [路标档案馆：黑流树海地图规划](https://www.lubiao.wiki/tools/blackstream-route)（感谢 Shadowfax 提供数据集）
  - [YusJade/BlackFlow](https://github.com/YusJade/BlackFlow)
  - [Huangxuanming0911/black-flow-route-planner](https://github.com/Huangxuanming0911/black-flow-route-planner)
  - [MaaAssistantArknights](https://github.com/MaaAssistantArknights/MaaAssistantArknights)
