# CGA 原子接口与 JS 封装清单

[统一入口](../../cgaapi.js#L1) 通过 `require('bindings')('node_cga')` 取得原生扩展对象 `cga`，在同一对象上添加 JS 方法并[返回给脚本](../../cgaapi.js#L17977)。重构时可按方法名查下表，区分原生能力和 JS 增加的业务规则。

## 统计范围与判断依据

本次按 2026-12-13 的工作区源码核对，业务项目 `CGAssistantJS` 版本为 `710b47d`，源码项目 `CGAssistant` 版本为 `36ba161`。原生接口以 [CGANode 的导出表](../../../CGAssistant/CGANode/main.cc#L424) 为准，按方法名去重。

| 原生接口类型 | C++ 导出 | `cgaapi.js` 已引用 | `cgaapi.js` 未引用 |
| --- | ---: | ---: | ---: |
| 原子操作 | 98 | 48 | 50 |
| 异步事件等待 | 11 | 10 | 1 |
| 连接与复合操作 | 4 | 3 | 1 |
| **合计** | **113** | **61** | **52** |

- **原子操作**按客户端请求次数划分。正常执行一次原生方法，CGANode 调用一次 `g_CGAInterface` 的对应方法，CGALib 发起一次 RPC。这里的“原子”只描述调用粒度，不承诺事务性或游戏状态立即更新。
- **已引用**包括直接调用和传递函数引用。入口直接调用了 60 种原生方法，另有 [`setTimeout(cga.LogBack, 500)`](../../cgaapi.js#L485) 传入的 `LogBack`。统计只覆盖 `cgaapi.js`，其他脚本仍可通过 `cga` 使用表中的全部导出。
- **接口来源**按导出名区分，大小写有意义。例如 `cga.GetMapXY` 是原生接口，`cga.getMapXY` 是 JS 封装。[助手 GUI 的 `cga.gui.GetSettings`](../../cgaapi.js#L16740) 通过本地 HTTP 请求获取配置，单独属于桌面助手接口。

## 原子操作

表中省略 `cga.` 前缀。以 `GetMapIndex` 为例，[Node 绑定](../../../CGAssistant/CGANode/map.cc#L262) 调用同名的 [CGALib 方法](../../../CGAssistant/CGALib/gameinterface.cpp#L595)，一次请求返回三个地图索引。

| 功能 | `cgaapi.js` 已引用 | `cgaapi.js` 未引用 |
| --- | --- | --- |
| 状态与时间 | `GetWorldStatus` `GetGameStatus` `GetSysTime` | `IsInGame` `GetBGMIndex` |
| 角色与队伍 | `GetPlayerInfo` `GetTeamPlayerInfo` | `SetPlayerFlagEnabled` `IsPlayerFlagEnabled` `UpgradePlayer` `ChangeTitleName` `ChangePersDesc` |
| 角色技能 | `GetSkillsInfo` | `IsSkillValid` `GetSkillInfo` `GetSubSkillInfo` `GetSubSkillsInfo` |
| 物品与银行 | `GetItemInfo` `GetItemsInfo` `GetBankItemsInfo` `GetBankGold` | `IsItemValid` |
| 物品与金币操作 | `DropItem` `UseItem` `MoveItem` | `MoveGold` |
| 宠物 | `GetPetInfo` `GetPetsInfo` `GetBankPetsInfo` `MovePet` | `IsPetValid` `DropPet` `ChangePetState` `ChangePetName` `UpgradePet` |
| 宠物技能与图鉴 | — | `IsPetSkillValid` `GetPetSkillInfo` `GetPetSkillsInfo` `GetPicBooksInfo` |
| 地图与坐标 | `GetMapName` `GetMapIndex` `GetMapXY` `GetMapXYFloat` `GetMapUnits` | `GetMoveSpeed` `IsMapCellPassable` |
| 地图数据 | `GetMapCollisionTableRaw` `GetMapCollisionTable` `GetMapObjectTable` `GetMapTileTable` `RequestDownloadMap` | — |
| 移动与登出 | `WalkTo` `TurnTo` `ForceMove` `FixMapWarpStuck` `LogBack` | `ForceMoveTo` `LogOut` |
| 菜单与商店 | `PlayerMenuSelect` `ClickNPCDialog` `BuyNPCStore` `SellNPCStore` | `UnitMenuSelect` |
| 请求与交易 | `DoRequest` `EnableFlags` `TradeAddStuffs` | — |
| 聊天与动作 | `SayWords` `ChangeNickName` | `PlayGesture` |
| 名片与邮件 | — | `GetCardsInfo` `GetCardsRecvMsg` `SetCardRecvMsgState` `DeleteCard` `SendMail` `SendPetMail` |
| 生产与鉴定 | `GetCraftsInfo` `GetCraftStatus` `GetImmediateDoneWorkState` `SetImmediateDoneWork` `StartWork` `CraftItem` `AssessItem` | `GetCraftInfo` |
| 战斗信息 | — | `GetBattleUnits` `GetBattleContext` |
| 战斗指令 | — | `BattleNormalAttack` `BattleSkillAttack` `BattleRebirth` `BattleGuard` `BattleEscape` `BattleExchangePosition` `BattleChangePet` `BattleUseItem` `BattlePetSkillAttack` `BattleDoNothing` |
| 界面与服务器 | — | `IsUIDialogPresent` `SetGameTextUIEnabled` `GetGameServerInfo` |

## 异步事件等待

这类接口接收回调，等待客户端通知。以 [`AsyncWaitNPCDialog`](../../../CGAssistant/CGANode/npc.cc#L148) 为例，扩展登记回调、检查已缓存的对话通知，并按超时参数设置计时器。点击选项由另一个接口 `ClickNPCDialog` 完成。

| 功能 | `cgaapi.js` 已引用 | `cgaapi.js` 未引用 |
| --- | --- | --- |
| 地图与菜单 | `AsyncWaitDownloadMap` `AsyncWaitPlayerMenu` | `AsyncWaitUnitMenu` |
| NPC 与工作 | `AsyncWaitNPCDialog` `AsyncWaitWorkingResult` | — |
| 聊天与交易 | `AsyncWaitChatMsg` `AsyncWaitTradeStuffs` `AsyncWaitTradeDialog` `AsyncWaitTradeState` | — |
| 战斗与连接 | `AsyncWaitBattleAction` `AsyncWaitConnectionState` | — |

## 连接与复合操作

| 功能 | `cgaapi.js` 已引用 | `cgaapi.js` 未引用 |
| --- | --- | --- |
| 连接初始化 | `AsyncConnect` | `Connect` |
| 移动与等待 | `AsyncWalkTo` `AsyncWaitMovement` | — |

- [`Connect` 和 `AsyncConnect`](../../../CGAssistant/CGANode/connect.cc#L36) 负责建立连接和注册事件通知。
- [`AsyncWalkTo`](../../../CGAssistant/CGANode/map.cc#L696) 在行走过程中多次查询状态、坐标和地图，并按需调用 `WalkTo`。[`AsyncWaitMovement`](../../../CGAssistant/CGANode/map.cc#L1020) 轮询移动状态和目标条件。两者都由 C++ 实现，内部涉及多次请求。

## JS 封装与重构边界

下表选取常见的 JS 方法，列出拆分时需要保留的行为。方法名链接指向本次核对的实现位置。

| JS 方法 | 依赖的原生接口 | JS 负责的逻辑 |
| --- | --- | --- |
| [`travel.camp.getRegion`](../../cgaapi/travel/camp.js) | 无 | 按传入的地图名和坐标判断区域，无法匹配时返回 `null` |
| [`isInBattle`](../../cgaapi.js#L494) | `GetWorldStatus` | 判断世界状态是否为 10 |
| [`getInventoryItems`](../../cgaapi.js#L702) | `GetItemsInfo` | 筛选位置 8 至 99 的物品，返回数组 |
| [`getEquipItems`](../../cgaapi.js#L709) | `GetItemsInfo` | 筛选位置 0 至 7 的装备，返回数组 |
| [`getEquipCrystal`](../../cgaapi.js#L716) | `GetItemsInfo` | 查找位置 7 的水晶，未找到时返回 `undefined` |
| [`getItemCount`](../../cgaapi.js#L7081) | `GetItemsInfo` | 按名称、ID 或函数筛选，第二个参数为 `true` 时计入装备，匹配物品的数量不大于 0 时按 1 件计 |
| [`getMapXY`](../../cgaapi.js#L6659) | `GetMapXYFloat` | 将两个坐标分别除以 64，再用 `parseInt` 取整 |
| [`isInNormalState`](../../cgaapi.js#L499) | `GetWorldStatus`、`GetGameStatus` | 世界状态为 9 时再判断游戏状态是否为 3 |
| [`getMapInfo`](../../cgaapi.js#L343) | `GetMapXY`、`GetMapIndex`、`GetMapName` | 在坐标对象上补充 `indexes`、`index3` 和 `name` |
| [`getTeamPlayers`](../../cgaapi.js#L9784) | `GetTeamPlayerInfo`、`GetMapUnits`、`GetPlayerInfo` | 合并队员信息并标记当前角色 |
| [`sayLongWords`](../../cgaapi.js#L13086) | `SayWords` | 每 100 个字符串代码单元分段发送，单次调用可能发出多次请求 |

按[模块化设计](cgaapi模块化设计.md)每次只重构一个业务模块，优先拆分只依赖输入参数的规则。处理背包查询时，可以保留 `GetItemsInfo` 作为现有数据来源，只迁移物品筛选和计数规则。迁移前还要查看循环、回调和共享状态，单看依赖的接口种数无法判断执行次数。

后续拆分会改变入口文件中的直接引用。更新清单时，从 `CGANode/main.cc` 核对导出，在对应的 `.cc` 实现和 [`CGALib/gameinterface.cpp`](../../../CGAssistant/CGALib/gameinterface.cpp) 中核对请求次数，再按名称与 `cgaapi.js` 的实际引用比对。已迁移的 JS 方法可从[通用 API 功能索引](../../cgaapi/AGENTS.md)查找。
