# 通用 API 功能索引

功能模块导出包含公开方法的对象，辅助函数和常量留在文件内。调用方在文件顶部一次引入整个模块，通过 `模块名.方法名(...)` 使用。目录划分、导入示例和旧接口迁移方式见 [CGA API 模块化设计](../doc/technical/cgaapi模块化设计.md)。

- path: `fileName.js`
  desc: `fileName.FileNameEscape` 转义文件名中的 Windows 保留字符，`fileName.FileNameUnescape` 还原对应的百分号编码
  doc:
