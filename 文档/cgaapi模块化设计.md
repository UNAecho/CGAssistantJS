# CGA API 模块化设计

`cgaapi/` 按功能分目录，每个功能文件通过 CommonJS 的 `module.exports` 导出包含公开方法的对象。使用方像 Python 的 `import camp` 一样，在文件顶部用 `require` 引入整个模块，通过 `模块名.方法名(...)` 调用。模块以后增加公开方法，同一行导入即可访问。

## 调用示例

营地区域判断迁入 `cgaapi/travel/camp.js` 后，项目根目录的脚本可以这样调用。

```js
const camp = require('./cgaapi/travel/camp');

const region = camp.getRegion('肯吉罗岛', { x: 470, y: 200 }); // '沙滩域'
```

相对路径从调用文件所在目录算起。位于 `通用挂机脚本/公共模块/` 的插件用 `require('../../cgaapi/travel/camp')` 引入同一个模块。

现有的 `cgaapi/fileName.js` 导出转义和还原两个方法。根目录脚本只需导入一次。

```js
const fileName = require('./cgaapi/fileName');

const encoded = fileName.FileNameEscape('角色/A'); // '角色%2FA'
const decoded = fileName.FileNameUnescape(encoded); // '角色/A'
```

## 迁移已有接口

以一个接口及其项目内调用点为单位迁移。例如，将区域判断移入 `camp.js`，把调用点从 `cga.travel.camp.getRegion(...)` 改为 `camp.getRegion(...)`，并删除该方法在 `cga` 上的旧挂载。游戏连接和原生操作由 `cgaapi.js` 提供，调用方把读到的地图名和坐标传给营地模块。新增业务方法直接在所属模块导出。
