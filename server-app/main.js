/**
 * 库存管理系统 —— 服务器版（Electron 外壳）
 * 启动即运行内嵌 Web 服务，窗口仅作控制面板；关闭窗口后服务在托盘继续运行。
 */
'use strict';

const { app, BrowserWindow, Tray, Menu, ipcMain, shell, clipboard, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const APP_DIR = path.join(__dirname, '..');
const WEB_DIR = path.join(APP_DIR, 'web');
const USER_DATA = app.getPath('userData');
const DATA_DIR = path.join(USER_DATA, 'inventory-data');
const CONF_FILE = path.join(USER_DATA, 'server-config.json');

let mainWindow = null;
let tray = null;
let serverInst = null;
let quitting = false;
let config = loadConfig();

function loadConfig() {
  try {
    if (fs.existsSync(CONF_FILE)) return { port: 8080, minimizeOnStart: false, ...JSON.parse(fs.readFileSync(CONF_FILE, 'utf8')) };
  } catch (e) { /* ignore */ }
  return { port: 8080, minimizeOnStart: false };
}
function saveConfig() {
  try {
    fs.mkdirSync(USER_DATA, { recursive: true });
    fs.writeFileSync(CONF_FILE, JSON.stringify(config, null, 2), 'utf8');
  } catch (e) { /* ignore */ }
}

function localIPs() {
  const out = [];
  const ifs = os.networkInterfaces();
  for (const name of Object.keys(ifs)) {
    for (const a of (ifs[name] || [])) {
      if (a.family === 'IPv4' && !a.internal) out.push({ name, address: a.address });
    }
  }
  return out;
}

function statusPayload(extra) {
  return {
    running: !!(serverInst && serverInst.server && serverInst.server.listening),
    port: config.port,
    ips: localIPs(),
    dataDir: DATA_DIR,
    configFile: CONF_FILE,
    autoStart: app.getLoginItemSettings().openAtLogin,
    version: app.getVersion(),
    ...(extra || {})
  };
}
function pushStatus(extra) {
  if (mainWindow && mainWindow.webContents) {
    mainWindow.webContents.send('status', statusPayload(extra));
  }
  updateTrayMenu();
}

function startServer() {
  const { createInventoryServer } = require(path.join(WEB_DIR, 'server.js'));
  serverInst = createInventoryServer({
    port: config.port,
    publicDir: path.join(WEB_DIR, 'public'),
    dataDir: DATA_DIR
  });
  return serverInst.start().then(() => {
    pushStatus({ message: '服务已启动' });
  }).catch(e => {
    let msg = e.message;
    if (e.code === 'EADDRINUSE') msg = `端口 ${config.port} 已被占用，请在下方更换端口后重试`;
    pushStatus({ error: msg });
  });
}

async function restartServer(newPort) {
  const port = Number(newPort);
  if (!port || port < 1 || port > 65535) return { error: '端口必须是 1-65535 的数字' };
  if (serverInst) await serverInst.stop();
  config.port = port;
  saveConfig();
  await startServer();
  const s = statusPayload();
  return s.error ? { error: s.error } : { ok: true, port };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 880, height: 720, minWidth: 680, minHeight: 560,
    title: '库存管理系统 · 服务器版',
    icon: path.join(APP_DIR, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  mainWindow.setMenu(null);
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.webContents.on('did-finish-load', () => pushStatus());
  mainWindow.on('close', e => {
    if (!quitting) { e.preventDefault(); mainWindow.hide(); }
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

function updateTrayMenu() {
  if (!tray) return;
  const s = statusPayload();
  const ctx = Menu.buildFromTemplate([
    { label: `库存管理系统 · ${s.running ? '运行中' : '已停止'}`, enabled: false },
    { label: `本机地址 http://localhost:${s.port}`, enabled: s.running, click: () => shell.openExternal(`http://localhost:${s.port}`) },
    { type: 'separator' },
    { label: '显示控制面板', click: () => { if (mainWindow) { mainWindow.show(); mainWindow.focus(); } } },
    { label: '打开数据目录', click: () => shell.openPath(DATA_DIR) },
    { type: 'separator' },
    { label: '退出（同时停止服务）', click: () => { quitting = true; app.quit(); } }
  ]);
  tray.setContextMenu(ctx);
  tray.setTitle ? tray.setTitle(s.running ? '' : '') : null;
  tray.setToolTip(`库存管理系统 · ${s.running ? '运行中' : '已停止'} · http://localhost:${s.port}`);
}

function createTray() {
  try {
    tray = new Tray(path.join(APP_DIR, 'build', 'icon.ico'));
    tray.on('click', () => { if (mainWindow) { mainWindow.show(); mainWindow.focus(); } });
    updateTrayMenu();
  } catch (e) { /* 托盘创建失败不影响主功能 */ }
}

// ---------- IPC ----------
ipcMain.handle('get-status', () => statusPayload());
ipcMain.handle('open-url', (e, url) => shell.openExternal(url));
ipcMain.handle('copy-text', (e, text) => { clipboard.writeText(text); return true; });
ipcMain.handle('restart', (e, port) => restartServer(port));
ipcMain.handle('set-autostart', (e, on) => {
  app.setLoginItemSettings({ openAtLogin: !!on, args: ['--hidden'] });
  pushStatus();
  return app.getLoginItemSettings().openAtLogin;
});
ipcMain.handle('open-path', (e, p) => shell.openPath(p));
ipcMain.handle('quit-app', () => { quitting = true; app.quit(); });
ipcMain.handle('hide-window', () => { if (mainWindow) mainWindow.hide(); });

// ---------- 生命周期 ----------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => { if (mainWindow) { mainWindow.show(); mainWindow.focus(); } });

  app.whenReady().then(async () => {
    createTray();
    createWindow();
    await startServer();
    if (config.minimizeOnStart && mainWindow) mainWindow.hide();
  });

  app.on('window-all-closed', e => { /* 托盘常驻，不退出 */ });
  app.on('before-quit', async () => {
    quitting = true;
    if (serverInst) await serverInst.stop();
  });
}
