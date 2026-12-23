# cga项目（业务层）

## 开发规则

- 遵循复用性、可扩展性。禁止为了一个简单需求重复造轮子

### API 模块导入与命名

- 项目中直接使用独立 API 模块时，必须在文件顶部用 `const` 和 `require` 导入整个模块，禁止解构导入。
- 模块变量名应清晰体现业务职责，无需与文件名一致。同一模块在整个项目中使用相同的变量名。
- 统一使用 `模块变量名.方法名(...)` 调用，方法名与导出名一致，禁止为 API 方法设置别名。

例如，在项目根目录的脚本中解析兑换商店的 NPC 对话时，可以这样调用

```js
const exchangeStore = require('./cgaapi/store/exchange');

const store = exchangeStore.parseExchangeStoreMsg(dlg);
```

## 目录索引

- path: `CGAssistant.exe`
  desc: 随业务脚本分发的 Windows 桌面助手，由 cga源码项目的 C++ 源码编译生成
  doc:

- path: `cgaapi.js`
  desc: 客户端连接、原生接口的 JS 封装及助手 GUI 调用
  doc: 

- path: `cgaapi/`
  desc: 通用 API 功能索引，按公开方法名查找从 cgaapi.js 拆出的实现
  doc: `cgaapi/AGENTS.md`

- path: `doc/`
  desc: 项目文档总索引，按业务用途和技术用途分组
  doc: `doc/AGENTS.md`

- path: `通用挂机脚本.js`
  desc: 助手加载的入口，读取当前角色配置、装配插件并启动主插件
  doc:

- path: `通用挂机脚本/`
  desc: 通用挂机脚本的主插件、子插件和公共模块
  doc: `通用挂机脚本/AGENTS.md`

- path: `常用数据/missions/`
  desc: 定居、就职、晋级等可复用的分阶段任务
  doc:

- path: `常用数据/`
  desc: 职业、技能、声望和宠物等业务数据
  doc:

- path: `常用数据/petGradeCore.js`
  desc: 宠物算档、野生入手与升级成长的计算核心
  doc: [宠物算档器设计与资料来源](doc/technical/宠物算档器设计与资料来源.md)

- path: `leo/`
  desc: 其他作者开发的通用api，禁止使用
  doc: 

- path: `emogua/`
  desc: 其他作者开发的通用api，禁止使用
  doc: 

- path: `emogua1/`
  desc: 其他作者开发的通用api，禁止使用
  doc:
