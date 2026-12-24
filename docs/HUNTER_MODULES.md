# 追猎者模块设计与扩展指南

维护入口：规则通过 hunters/index.mjs 注册，具体职责见 hunters/README.md，应用上下文组装和命令执行在根目录 app.js 的 buildHunterContext()、advanceHunter()、applyHunterCommand()。纯规则测试见 tests/test_advanced_hunters.mjs、tests/test_roster_season_rules.mjs。历史逐项核对不能覆盖当前实现和测试。

本页说明规则模块的当前运行接口。应用组装与命令执行入口见[系统架构](ARCHITECTURE.md)，按追猎者定位测试见[维护者索引](README.md)和 `tests/test_advanced_hunters.mjs`、`tests/test_roster_season_rules.mjs`。

## 目标

追猎者规则与界面、地图数据分离。每个追猎者是 `hunters/` 下的一个独立 ES module，应用层只负责提供回合上下文、执行声明式指令和播放动画。新增追猎者不会修改地图、玩家移动、识别或其它追猎者的状态。

## 文件职责

- `hunters/HunterBase.mjs`：公共基类，提供位置、回合计数、默认最短路移动、八方向/全图移动辅助、追上玩家时的 `attack()` 和 `planTurn()`。
- `hunters/ProtoHunter.mjs`：猎犬 proto，沿含曲折密道的最短路径每回合移动一格。
- `hunters/ChargerHunter.mjs`：无阻冲锋官，回合移动预算递增，并在第二步移动完成后返回阶段转换动画序列。
- `hunters/JetHunter.mjs`：喷气人，地面沿线移动与空中八方向移动交替，并在起飞/落地阶段返回转换动画。
- `hunters/KnightHunter.mjs`：B-8 最后的骑士，按节点坐标执行真正的马走日跳跃；`hunters/DiceHunter.mjs`：B-2 震风虫，随机步数示例规则。
- `hunters/AdvancedHunters.mjs`：C-2～C-8、B-3～B-7、B-9～B-10、A-1～A-10 与 S 的声明式规则实现；同族薄包装文件保持一追猎者一模块的导入约定。
- `hunters/Ama10Hunter.mjs`：A-17 `AMa-10` 独立规则模块，基于 4 层 Alpha-Beta 追逃博弈与 13 格信号维系区脱离结算。
- `hunters/tactical-ai.mjs`：全主动移动 BOSS 共用的统一战术博弈内核（地图拓扑与曲折密道精确耗步、玩家 AP 与空地连穿意图预测、堵门与资源封锁评分、严格走满步数枚举、多单位协同合围与特殊位移图多步搜索）。
- `hunters/index.mjs`：唯一注册入口，导出 `HUNTER_CLASSES`、`HUNTER_DEFINITIONS`、`hunterDefinition()` 和 `createHunter()`。

## 运行时接口

### 构造与状态

```js
class MyHunter extends HunterBase {
  get id() { return "my-hunter"; }
  get name() { return "我的追猎者"; }
  get description() { return "规则说明"; }
  get color() { return "purple"; }
}
```

实例拥有 `position`（节点 ID）和 `steps`（已开始的回合数）。`beginTurn()` 会递增 `steps` 并返回本回合移动预算；`movesThisTurn()` 可覆盖为固定或动态预算。

### 回合上下文

应用层通过 `buildHunterContext()` 提供：

- `nodes`：整张地图节点数组（含 `id`、`row`、`column`、`type` 等）；
- `edges`：地图连线；
- `player`、`hunter`：玩家和追猎者当前节点 ID；
- `path`：考虑曲折密道后的最短路径；
- `lineDistances`：从玩家反向 BFS 得到的最短线距离；
- `twistedLinks`、`mapEffects`：密道和封印等地图效果；
- `moveBudget`、`turn`：本回合预算与回合号。
- `memory`：应用层持久化的规则记忆（访问过的节点、召唤、锁定、休眠等）；
- `units`：主追猎者之外的召唤物/分身单位；
- `playerMoved`、`playerPath`、`playerItemUse`：玩家本回合行为，用于 A-4、A-8、A-9 等规则；
- C-2 保留普通玩家移动的一次完整最短路径，累计两次成功移动行动后再调用一次 `advanceHunter()`；追猎者可以重复经过旧节点，但应用层只拦截玩家最终落在 `memory.visitedNodes` 中追猎者走过的节点，不检查本次路径的中间节点；若落点是曲折密道端点，则同时检查传送后的最终落点；这些禁行节点会在地图上以红色圈、叉和“禁行”标签标注；`LCBHunter.getState()` 会暴露 `c2PlayerSteps`、追猎者轨迹和待处理回合，便于调试；
- C-3 首回合初始化第二名骑士，主单位保留最远出生点，副单位优先放在地图另一远角且不与主单位相邻；后续两名单位协同追逐，行动力过半时随机一名狂暴三格、另一名消失；
- B-3 在既有国度内每回合最多移动六格；本回合路径第一次跨出国度时允许走出这一格，但立即停止，不继续用六格预算穿过国度外节点；国度节点仍写入 `memory.kingdomNodes`，玩家在国度内的非脚步道具移动会被应用层拦截；
- B-4 按玩家先行动、追猎者后行动结算：先检查玩家当前是否进入追猎者周围横、竖、斜向的一圈八个相邻格；若进入则本回合不移动并直接返回攻击指令，否则沿最短路径移动两格；攻击范围不是路径距离；
- B-6 每回合移动一格；第三回合起放置静止召唤物，玩家每次行动只检查起点和终点，只有停在召唤物所在节点才视为踩中并立即清除，中间经过不算，随后和平两回合；三回合未踩中则清除召唤物并变身，按半地图节点数的最短路径距离判定扩大范围，范围内直接返回追猎触发；
- B-10 首回合生成三名追猎者：主单位保留最远出生点，另外两名从距玩家较远且彼此尽量不相邻的节点中选择，优先分布到地图不同角落；之后三名单位各移动一步，应用层会分别预示三条行动结果并同步播放各单位的移动、攻击和素材动画；
- A-1 沿道路直线枚举所有可达节点，可任意选择步数，最终落在其中距离玩家最近的节点；移动仍必须经过实际道路连线，不穿墙、不跨裂缝。
- A-2 首回合生成两名分散的追猎者，主单位保留最远出生点，第二单位优先选择远离玩家且不与主单位相邻的位置；之后两名单位各沿最短路径移动一步，并轮流在九格范围内开炮。应用层会像 B-10 一样分别预示两条行动路线并同步播放移动、攻击和素材动画。
- A-4 本体不在场，不进行初始化落子；玩家每次完成一次行动，就在最终落点的上下左右相邻空格中随机落下一枚固定围棋子，使用加工品移动时落两枚，行动路径中的中间格不重复落子。地图方形区域内没有道路节点的格子也可落子。追猎判定按方形地图边界计算，玩家四周所有地图内相邻格都被棋子占据时触发，中央需要四枚、边缘需要三枚、角落需要两枚；不显示落子位置预示。
- A-7 每回合沿四个正交方向枚举最多三格的直线可达终点，在这些终点中按节点坐标的欧几里得距离选择距玩家最近的一个，再沿对应直线逐格移动；移动忽略道路连线，可穿墙，不会中途转向。
- 任何规则返回 `attack` 指令时，应用层都会同步记录为追猎触发并将状态卡切换为 `CAUGHT`；`trigger` 字段只用于说明具体触发原因。
- C-7 的旧轮胎完全由规则自动判断，不读取 `playerItemUse`：行动力不高于上限一半后，每个追猎者回合都会比较普通一步与同一行/列直线两格以内的候选落点，仅在旧轮胎落点严格更接近玩家时使用两格移动；该效果可在后续回合持续重复使用；
- `apMax`、`farthestNode`、`bossPool`：行动力上限、默认出生点和变身候选池。

玩家行动力由应用层按“完成一次移动行动”扣除 1 点；点击目标所经过的路径边数不会额外增加消耗，原地再次点击不扣除行动力。

规则类不得读取文件名、标注 Markdown、localStorage 或其它历史识别结果。

### `move(context)` 返回值

返回声明式数组，应用层会依次执行：

```js
{
  type: "move",
  from: "f3-r2-c1",
  to: "f3-r2-c2",
  mode: "path",          // path / flight / random-global 等
  ignorePath: false,      // true 时允许无视道路
  consumeMove: true,
  range: 1,
  directions: 8
}
```

`HunterBase.move()` 默认沿 `context.path` 逐格移动；需要特殊移动时覆盖 `move()`，仍应返回同样的指令格式。曲折密道由应用层在执行 `to` 节点后自动传送，因此规则只需选择密道节点即可利用它。

### `attack(context)` 返回值

当追猎者与玩家同节点时返回：

```js
{ type: "attack", kind: "pursuit", target: context.player, trigger: "same-node" }
```

高级规则还可返回 `spawn`、`despawn`、`transform`、`use-item`、`pause` 以及带 `effect` 的地图效果指令。应用层会将这些指令写入单位列表、规则记忆和地图效果，不要求追猎者模块直接操作 DOM。

也可以根据节点类型、地图效果或加工品返回其它攻击/特效指令。应用层的 `applyHunterCommand()` 负责校验来源、更新位置、触发传送、写入地图效果和日志。

### 阶段与动画

`visualStateForTurn({ phase, mode, moveBudget, plannedMoveCount })` 返回可选的：

- `phase`、`mode`：下一阶段状态；
- `preludeBefore` / `preludeAfter`：移动前/站定后的动画序列；
- `transitionTiming: "after-move"`：明确阶段转换必须在移动完成后播放；
- `transitionAfterMoves`：在第几步移动完成后切分动画。

`animationFor(action, visualState)` 将逻辑动作映射为素材名称，例如 `move_01`、`move_02` 或 `die_2`。素材路径由 `config/assets.json` 维护，规则类不应硬编码文件路径。

## 新增追猎者流程

1. 在 `hunters/` 新建 `MyHunter.mjs`，继承 `HunterBase`，只覆盖必要规则。
2. 在 `hunters/index.mjs` 引入并加入 `HUNTER_CLASSES`。该数组是唯一注册点，界面选择器会自动出现新条目。
3. 在 `config/assets.json` 的 `enemies` 下加入同 ID 的头像和动画；没有专属素材时，当前界面使用静态 SVG 占位，规则仍可运行。
4. 如有阶段/特殊动作，在 `tests/` 增加针对 `movesThisTurn()`、`move()`、`attack()` 和 `visualStateForTurn()` 的纯逻辑测试。
5. 运行 `npm test`，再在网页调试框中切换追猎者，确认移动、传送、攻击、镜像和撤销均不影响其它模块。

## 防止耦合的约束

- 不直接修改 `state.player`、`state.ap` 或 DOM；这些由应用层统一处理。
- 不保存跨回合的全局变量；需要规则记忆时只通过 `context.memory` 返回/更新声明式状态，阶段动画仍使用实例字段或 `visualStateForTurn()`。
- 不假设地图构造 ID；只依赖传入的节点、连线和上下文。
- 新增动画必须通过 `config/assets.json` 暴露，切换由应用层预加载和双层替换完成。
