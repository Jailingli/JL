// Electron 主进程 —— 库存管理系统
const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// 应用名称 & 版本
const APP_NAME = '库存管理系统';
const APP_VERSION = '1.0.0';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 640,
    title: `${APP_NAME} v${APP_VERSION}`,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false  // 让 preload 能 require
    },
    // Windows 下的任务栏图标（如有可放置 app/icon.ico）
    // icon: path.join(__dirname, 'app', 'icon.ico')
  });

  // 加载本地 HTML
  mainWindow.loadFile(path.join(__dirname, 'app', 'index.html'));

  // 默认开发时打开 DevTools（打包前注释掉）
  // mainWindow.webContents.openDevTools();

  // 设置菜单 —— 简化版，保留"导出数据"等入口
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '打开数据目录...',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '数据存储位置',
              message: '所有商品、出入库、人员数据保存在这个目录下：',
              detail: app.getPath('userData') + '\n\n（即系统用户目录下的"库存管理系统"文件夹）',
            });
          }
        },
        {
          label: '导出所有数据为 JSON...',
          click: () => {
            mainWindow.webContents.executeJavaScript(`
              (() => {
                const data = {};
                ['inv_products','inv_inbound','inv_outbound','inv_staff','inv_locations'].forEach(k => {
                  try { data[k] = JSON.parse(localStorage.getItem(k) || 'null'); } catch(e) { data[k] = null; }
                });
                return data;
              })()
            `).then(data => {
              dialog.showSaveDialog(mainWindow, {
                title: '导出数据',
                defaultPath: `库存管理备份_${new Date().toISOString().slice(0,10)}.json`,
                filters: [{ name: 'JSON 文件', extensions: ['json'] }]
              }).then(result => {
                if (!result.canceled && result.filePath) {
                  fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf-8');
                  const message = `已导出到 ${result.filePath}`;
                  mainWindow.webContents.executeJavaScript(`toast(${JSON.stringify(message)}, 'ok')`);
                }
              });
            });
          }
        },
        { type: 'separator' },
        { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '数据说明',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '数据说明',
              message: '本系统所有数据存储在浏览器（Electron）的 localStorage 中。',
              detail: '位置：' + app.getPath('userData') + '\n\n' +
                      '数据包含：\n' +
                      '  ✅ 商品清单（含储存地点、安全库存）\n' +
                      '  ✅ 入库记录（含红冲）\n' +
                      '  ✅ 领用记录（含红冲）\n' +
                      '  ✅ 人员名单\n' +
                      '  ✅ 储存地点\n\n' +
                      '建议定期用"文件 → 导出所有数据为 JSON"备份。'
            });
          }
        },
        { role: 'about', label: '关于' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
