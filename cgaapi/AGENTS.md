# 通用 API 功能索引

提供多个相关方法的模块可以像 `fileName.js` 一样，创建本文件的 `const api = {}`，在上面定义公开成员，并在末尾用 `module.exports = api` 导出。辅助函数和常量可直接在文件内声明。只提供一个函数的模块可以直接导出该函数。

每个文件在顶部用 `require` 加载自己的直接依赖。`cgaapi.js` 在顶部的 `require` 之后集中用 `Object.assign` 将各功能模块的公开方法挂到 `cga` 上。后续拆出的模块也在这里挂载。

- path: `fileName.js`
  desc: `cga.FileNameEscape` 转义文件名中的 Windows 保留字符，`cga.FileNameUnescape` 还原对应的百分号编码
  doc:
