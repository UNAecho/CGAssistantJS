# 通用 API 功能索引

按 `cga` 上的公开方法名查找已拆出的实现文件。模块职责、服务依赖和接口迁移示例见 [CGA API 模块化设计](../doc/technical/cgaapi模块化设计.md)。

- path: `fileName.js`
  desc: `cga.FileNameEscape` 转义文件名中的 Windows 保留字符，`cga.FileNameUnescape` 还原对应的百分号编码
  doc:

- path: `store/exchange.js`
  desc: `cga.parseExchangeStoreMsg` 从兑换商店的 NPC 对话中解析所需材料、商品列表和兑换数量，`cga.exchangeItemFromStore` 按指定组数或全部可用材料兑换目标商品
  doc:
