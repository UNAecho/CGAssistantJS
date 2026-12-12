# CGA API 模块化设计

`cgaapi.js` 的目标职责是连接客户端并组装统一的 `cga`。脚本通过 `require('./cgaapi')(callback)` 取得 `cga`，连接成功后执行 `callback`。实现可以从任意一级拆出，脚本继续按 `cga.walkList`、`cga.travel.camp.getRegion`、`cga.travel.falan.toCamp` 等公开路径调用。

## 核心能力与业务模块

- **核心层**封装直接面向客户端的原子操作，以及多个业务共同依赖的能力。例如，`GetMapIndex` 查询地图索引，`AsyncWalkTo` 执行底层行走，`walkList` 组合地图查询、寻路和行走，作为可复用的移动服务提供。
- **业务模块**按营地、回补等业务组织。营地模块决定从哪张地图出发、走哪条路线、何时传送，实际查询地图和行走交给核心服务。
- **无状态逻辑**用普通函数或 CommonJS 函数集合导出。例如，已拆出的 `cgaapi/fileName.js` 可由纯工具的使用方直接导入，统一入口也将这两个函数公开为 `cga.FileNameEscape` 和 `cga.FileNameUnescape`。

入口按连接创建核心服务，在组装业务模块时一次传入该模块需要的服务对象。同一连接的业务共用一个移动服务。各业务目录可以集中组装所属子模块，入口按功能挂载公开方法。这样，入口加载业务模块，业务模块通过收到的服务执行操作，模块依赖始终从业务指向核心。

## 营地调用示例

`cga.travel.camp.getRegion('肯吉罗岛', { x: 470, y: 200 })` 返回 `'沙滩域'`。区域规则属于营地业务，所需数据已由参数提供，这个函数可以直接从营地模块导出并挂到原路径。

`cga.travel.falan.toCamp(cb, noWarp)` 需要读取客户端状态。以现有地图索引 `44692` 的分支为例，拆分后，营地模块使用组装时收到的地图和移动服务，`cb` 是这一次行程的回调。

```js
if (map.GetMapIndex().index3 == 44692) {
    movement.walkList([[0, 20, '圣骑士营地']], cb);
    return;
}
```

同一个移动服务也向脚本提供 `cga.walkList(list, cb)`。完整的 `toCamp` 还使用物品、队伍和法兰传送石等能力。`toCamp`、`getRegion` 和 `walkList` 当前的实现位于 [cgaapi.js](../../cgaapi.js)。

## 移动状态的归属

`isMoveThinking` 是 `walkList` 用来判断能否开始下一次行走的占用标记。当前 `walkList` 在开始时检查并置位，正常完成时先清除标记再执行回调。`freqMove` 在 `moveThink('freqMove')` 或 `moveThink('freqMoveMapChanged')` 判定中断时也会清除标记。竞技场脚本的 `gettitle` 和 `buyEquip` 各有一处在发起下一段行程前直接清除标记的赋值。见[竞技场脚本](<../../转职保证书(刷竞技场).js>)。

拆分后由每个连接的移动服务持有这份状态。`walkList` 的结束和 `freqMove` 的中断由服务内部处理，竞技场脚本的两处赋值迁为在原有时机通过 `cga` 调用移动服务的释放占用操作。这些写入点迁移后，`cga.isMoveThinking` 通过只读 getter 返回服务的当前值。

## 迁移已有接口

1. 选定一个公开方法，核对调用路径、参数、返回值或回调约定，找出实现依赖的能力及共享状态的读写位置。
2. 将实现移入所属模块，在组装处传入依赖，并把方法接回原有的 `cga` 路径。涉及共享状态时，将相关写入一并迁给持有该状态的服务。
3. 从脚本原有的调用点核对返回值、回调参数和触发时机，按公开方法名把已迁移的实现文件登记到[通用 API 功能索引](../../cgaapi/AGENTS.md)。
