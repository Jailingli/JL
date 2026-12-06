# 库存管理系统

一个简易的仓库库存管理系统，支持浏览器版、Windows 桌面版（Electron）、多人联网 Web 版，以及双击即用的**服务器版 exe**（内置 Web 服务，无需装 Node.js）四种形态。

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

### 服务器版 exe（最省事的多人方案）

不想在服务器上装 Node.js、敲命令？直接用这个：双击 exe 即自动运行 Web 服务，窗口显示局域网访问地址。安装版/便携版在 [`installer` 分支](https://github.com/Jailingli/JL/tree/installer/dist)：

- [服务器版安装版](https://raw.githubusercontent.com/Jailingli/JL/installer/dist/%E5%BA%93%E5%AD%98%E7%AE%A1%E7%90%86%E7%B3%BB%E7%BB%9F-%E6%9C%8D%E5%8A%A1%E5%99%A8%E7%89%88-Setup-1.0.0.exe)
- [服务器版便携版](https://raw.githubusercontent.com/Jailingli/JL/installer/dist/%E5%BA%93%E5%AD%98%E7%AE%A1%E7%90%86%E7%B3%BB%E7%BB%9F-%E6%9C%8D%E5%8A%A1%E5%99%A8%E7%89%88-%E4%BE%BF%E6%90%BA%E7%89%88-1.0.0.exe)

窗口可关（缩到托盘，服务继续），支持改端口、开机自启、一键复制地址。详见 [`服务器版说明.md`](服务器版说明.md)。

自行构建：`npx electron-builder --win --x64 --config server-builder.json`。

## 数据存储

- **浏览器版**：保存在浏览器 `localStorage`
- **桌面版**：保存在 Electron 的 userData 目录
- **Web 版 / 服务器版**：集中保存在服务端数据文件（Web 版为 `web/data/db.json`，服务器版为 `%LOCALAPPDATA%\库存管理系统-服务器版\inventory-data\db.json`），密码 scrypt 哈希，支持增量合并避免并发覆盖

请定期通过管理员账号导出备份。

## 许可证

MIT
