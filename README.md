# 库存管理系统

一个简易的仓库库存管理系统，支持浏览器版、Windows 桌面版（Electron）和多人联网的 Web 版三种形态。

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

- [二合一安装包 v1.0.0](https://raw.githubusercontent.com/Jailingli/JL/installer/dist/%E5%BA%93%E5%AD%98%E7%AE%A1%E7%90%86%E7%B3%BB%E7%BB%9F-%E4%BA%8C%E5%90%88%E4%B8%80-v1.0.0.exe) —— 一个文件，双击后可选「安装到本机」或「便携模式」，两种方式功能完全相同。

默认账号 `admin` / `admin123`。

也可自行构建：

```bash
npm install
npm run dist:win
```

生成物在 `dist/` 目录。

### Web 版（多人联网，推荐服务器部署）

把 `web/` 文件夹整个放到服务器上，安装 Node.js 18+ 后运行：

```bash
cd web
node server.js 8080
```

Windows 用户可直接双击 `启动服务-Windows.bat`，Linux/macOS 用 `./启动服务-Linux.sh`。

然后其他人用浏览器访问 `http://服务器IP:8080` 即可，**多人共享同一份数据**。零第三方依赖，无需 `npm install`。详细部署步骤（含防火墙、开机自启、数据备份、从桌面版迁移）见 [`web/部署说明.md`](web/部署说明.md)。

## 数据存储

- **浏览器版**：保存在浏览器 `localStorage`
- **桌面版**：保存在 Electron 的 userData 目录
- **Web 版**：集中保存在服务器的 `web/data/db.json`，密码 scrypt 哈希，支持增量合并避免并发覆盖

请定期通过管理员账号导出备份。

## 许可证

MIT
