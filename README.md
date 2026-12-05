# 库存管理系统

一个简易的仓库库存管理系统，支持浏览器版和 Windows 桌面版（Electron）两种形态。

## 功能

- 首页仪表盘：商品种类、出入库单数、库存预警统计
- 商品管理：新增 / 编辑 / 删除商品，安全库存阈值设置
- 入库登记 / 领用登记：支持红冲（冲销错账）
- 库存预警、库存查询、CSV 导出
- Excel / CSV 数据导入（自动识别表头与列映射）
- 多用户与角色权限：管理员 / 入库员 / 领用员
- 操作日志审计

## 快速开始

### 浏览器版

直接用浏览器打开 `库存管理系统（浏览器版）.html`。首次使用默认账号 `admin` / `admin123`。

### Windows 桌面版

Windows x64 安装包已放在 [`installer` 分支](https://github.com/Jailingli/JL/tree/installer/dist)，可直接下载：

- [安装版 Setup](https://raw.githubusercontent.com/Jailingli/JL/installer/dist/%E5%BA%93%E5%AD%98%E7%AE%A1%E7%90%86%E7%B3%BB%E7%BB%9F%20Setup%201.0.0.exe)（推荐，可卸载）
- [便携版 Portable](https://raw.githubusercontent.com/Jailingli/JL/installer/dist/%E5%BA%93%E5%AD%98%E7%AE%A1%E7%90%86%E7%B3%BB%E7%BB%9F-v1.0.0-portable.exe)（免安装，双击运行）

默认账号 `admin` / `admin123`。

也可自行构建：

```bash
npm install
npm run dist:win
```

生成物在 `dist/` 目录。

## 数据存储

所有数据保存在浏览器 `localStorage`（桌面版为 Electron 的 userData 目录），不会上传到任何服务器。请定期通过管理员账号导出备份。

## 许可证

MIT
