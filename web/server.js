/**
 * 库存管理系统 —— Web 服务端
 * 零依赖：仅使用 Node.js 内置模块，服务器无需 npm install
 *
 * 启动： node server.js  [端口]
 * 默认端口 8080，可用环境变量 PORT 或命令行参数覆盖
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * 以「模块模式」启动：可指定端口、静态目录、数据目录。
 * Electron 服务器版把数据目录指向 userData，避免装到 Program Files 后无法写入。
 */
function createInventoryServer(options = {}) {
  const PORT = Number(options.port != null ? options.port : (process.argv[2] || process.env.PORT || 8080));
  const ROOT = __dirname;
  const PUBLIC_DIR = options.publicDir || path.join(ROOT, 'public');
  const DATA_DIR = options.dataDir || path.join(ROOT, 'data');
  const DB_FILE = path.join(DATA_DIR, 'db.json');

  const COMPRESSION = 3; // 0-9

  /* ============================================================
     数据文件（JSON 单文件，原子写入 + 串行化）
     ============================================================ */
  const EMPTY_DB = () => ({
    products: [], inbound: [], outbound: [], staff: [], locations: [], logs: [],
    users: [],
    meta: { createdAt: new Date().toISOString(), version: 1 }
  });

  let state = loadState();
  let writeQueue = Promise.resolve();

  function loadState() {
    try {
      if (!fs.existsSync(DB_FILE)) return EMPTY_DB();
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const s = JSON.parse(raw);
      // 补全缺失字段，兼容旧数据
      const base = EMPTY_DB();
      for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
      return s;
    } catch (e) {
      console.error('[启动] 数据文件读取失败，使用空库：', e.message);
      return EMPTY_DB();
    }
  }

  function persist() {
    // 串行化写入，避免并发写坏文件
    writeQueue = writeQueue.then(() => {
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        const tmp = DB_FILE + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
        fs.renameSync(tmp, DB_FILE);
      } catch (e) {
        console.error('[数据] 写入失败：', e.message);
      }
    });
    return writeQueue;
  }

  // 启动时初始化默认管理员
  (function initAdmin() {
    if (!state.users || state.users.length === 0) {
      state.users = [{
        username: 'admin',
        passwordHash: hashPassword('admin123'),
        role: 'admin',
        realName: '系统管理员',
        createTime: new Date().toISOString()
      }];
      persist();
      console.log('[初始化] 已创建默认管理员 admin / admin123');
    }
  })();

  /* ============================================================
     密码哈希（scrypt，加盐）
     ============================================================ */
  function hashPassword(plain) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(String(plain), salt, 64).toString('hex');
    return salt + ':' + hash;
  }
  function verifyPassword(plain, stored) {
    try {
      const [salt, hash] = String(stored).split(':');
      const calc = crypto.scryptSync(String(plain), salt, 64).toString('hex');
      return hash.length === calc.length &&
        crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(calc, 'hex'));
    } catch (e) { return false; }
  }

  /* ============================================================
     会话令牌（内存态，重启后需重新登录）
     ============================================================ */
  const sessions = new Map(); // token -> { username, role, realName, expire }
  const TOKEN_TTL = 12 * 60 * 60 * 1000; // 12 小时

  function issueToken(user) {
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, {
      username: user.username, role: user.role, realName: user.realName || user.username,
      expire: Date.now() + TOKEN_TTL
    });
    return token;
  }
  function getSession(req) {
    let token = req.headers['x-token'] || '';
    if (Array.isArray(token)) token = token[0];
    if (!token) return null;
    const s = sessions.get(token);
    if (!s) return null;
    if (s.expire < Date.now()) { sessions.delete(token); return null; }
    return { ...s, token };
  }
  function hasRole(session, ...roles) {
    return !!session && roles.includes(session.role);
  }

  /* ============================================================
     增量合并：避免多人同时新增时互相覆盖
     diff = { added: [], updated: [], removed: [id...] }
     ============================================================ */
  function applyDiff(table, diff) {
    if (!Array.isArray(state[table])) throw new Error('未知数据表：' + table);
    const list = state[table];
    const idKey = table === 'users' ? 'username' : 'id';

    if (Array.isArray(diff.removed)) {
      const rm = new Set(diff.removed.map(String));
      state[table] = list.filter(x => !rm.has(String(x[idKey])));
    }
    const upserts = [...(diff.added || []), ...(diff.updated || [])];
    for (const item of upserts) {
      if (!item || item[idKey] === undefined) continue;
      const idx = state[table].findIndex(x => String(x[idKey]) === String(item[idKey]));
      if (idx >= 0) state[table][idx] = { ...state[table][idx], ...item };
      else state[table].push(item);
    }
    state.meta.version = (state.meta.version || 0) + 1;
    persist();
  }

  /* ============================================================
     HTTP 工具
     ============================================================ */
  function send(res, code, obj, type) {
    const body = type === 'text' ? obj : JSON.stringify(obj);
    res.writeHead(code, {
      'Content-Type': type === 'text' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-Token',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    });
    res.end(body);
  }
  const ok = (res, data) => send(res, 200, { ok: true, data });
  const fail = (res, code, msg) => send(res, code, { ok: false, error: msg });

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let buf = '';
      req.on('data', c => {
        buf += c;
        if (buf.length > 20 * 1024 * 1024) { reject(new Error('请求体过大')); req.destroy(); }
      });
      req.on('end', () => {
        try { resolve(buf ? JSON.parse(buf) : {}); }
        catch (e) { reject(new Error('JSON 格式错误')); }
      });
      req.on('error', reject);
    });
  }

  const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.ico': 'image/x-icon', '.png': 'image/png', '.svg': 'image/svg+xml'
  };
  function serveStatic(req, res, pathname) {
    let rel = decodeURIComponent(pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.join(PUBLIC_DIR, rel.replace(/^\/+/, ''));
    // 防目录穿越
    if (!file.startsWith(PUBLIC_DIR)) return fail(res, 403, '禁止访问');
    fs.readFile(file, (err, data) => {
      if (err) {
        if (err.code === 'ENOENT') return fail(res, 404, '文件不存在');
        return fail(res, 500, '读取失败');
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(data);
    });
  }

  /* ============================================================
     路由
     ============================================================ */
  async function handleApi(req, res, url) {
    const pathname = url.pathname;
    const method = req.method;

    if (method === 'OPTIONS') return send(res, 200, {});

    // 登录（无需令牌）
    if (pathname === '/api/login' && method === 'POST') {
      const body = await readBody(req);
      const user = (state.users || []).find(u => u.username === String(body.username || '').trim());
      if (!user || !verifyPassword(body.password, user.passwordHash)) {
        return fail(res, 401, '用户名或密码错误');
      }
      const token = issueToken(user);
      return ok(res, {
        token,
        user: { username: user.username, role: user.role, realName: user.realName || user.username }
      });
    }

    // 以下接口均需令牌
    const s = getSession(req);
    if (!s) return fail(res, 401, '登录已过期，请重新登录');

    // 拉取全量数据（密码哈希不外泄）
    if (pathname === '/api/state' && method === 'GET') {
      return ok(res, {
        products: state.products, inbound: state.inbound, outbound: state.outbound,
        staff: state.staff, locations: state.locations, logs: state.logs,
        users: (state.users || []).map(u => ({
          username: u.username, role: u.role, realName: u.realName, createTime: u.createTime
        })),
        meta: state.meta,
        serverTime: new Date().toISOString()
      });
    }

    // 增量保存业务数据
    if (pathname === '/api/save' && method === 'POST') {
      const body = await readBody(req);
      const table = body.table;
      const allowed = {
        products: ['admin'], inbound: ['admin', 'inbound'], outbound: ['admin', 'outbound'],
        staff: ['admin'], locations: ['admin'], logs: ['admin', 'inbound', 'outbound']
      }[table];
      if (!allowed) return fail(res, 403, '无权写入该数据');
      if (!hasRole(s, ...allowed)) return fail(res, 403, '当前角色无权执行此操作');
      try {
        // 整表替换（用于储存地点等字符串数组）
        if (Array.isArray(body.replace)) {
          state[table] = body.replace;
          state.meta.version = (state.meta.version || 0) + 1;
          persist();
          return ok(res, { version: state.meta.version });
        }
        applyDiff(table, body.diff || {});
        return ok(res, { version: state.meta.version });
      } catch (e) { return fail(res, 400, e.message); }
    }

    // 用户表增量同步（管理员）
    if (pathname === '/api/users/sync' && method === 'POST') {
      if (!hasRole(s, 'admin')) return fail(res, 403, '只有管理员可以管理账号');
      const body = await readBody(req);
      const sanitize = (u) => ({
        username: String(u.username || '').trim(),
        role: u.role,
        realName: String(u.realName || u.username || '').trim(),
        createTime: u.createTime || new Date().toISOString()
      });
      try {
        if (Array.isArray(body.removed)) {
          state.users = state.users.filter(x => !body.removed.includes(x.username));
        }
        for (const raw of [...(body.added || []), ...(body.updated || [])]) {
          if (!raw || !raw.username) continue;
          const u = sanitize(raw);
          const idx = state.users.findIndex(x => x.username === u.username);
          if (idx >= 0) state.users[idx] = { ...state.users[idx], ...u };
          else state.users.push(u);
          if (raw.password) {
            if (String(raw.password).length < 6) return fail(res, 400, '密码至少 6 位');
            state.users[idx >= 0 ? idx : state.users.length - 1].passwordHash = hashPassword(raw.password);
          } else if (idx < 0) {
            return fail(res, 400, '新账号必须设置密码');
          }
          if (u.username === s.username) { s.role = u.role; s.realName = u.realName; }
        }
        state.meta.version = (state.meta.version || 0) + 1;
        persist();
        return ok(res, { version: state.meta.version });
      } catch (e) { return fail(res, 400, e.message); }
    }

    // 用户管理（仅管理员）
    if (pathname === '/api/users' && method === 'POST') {
      if (!hasRole(s, 'admin')) return fail(res, 403, '只有管理员可以管理账号');
      const body = await readBody(req);
      const action = body.action;
      // password 字段由服务端哈希，忽略客户端传来的 hash
      const sanitize = (u) => ({
        username: String(u.username || '').trim(),
        role: u.role, realName: String(u.realName || u.username || '').trim(),
        createTime: u.createTime || new Date().toISOString()
      });
      if (action === 'add') {
        const u = sanitize(body.user || {});
        if (!u.username) return fail(res, 400, '用户名不能为空');
        if ((state.users || []).some(x => x.username === u.username)) return fail(res, 400, '用户名已存在');
        if (!body.password || String(body.password).length < 6) return fail(res, 400, '密码至少 6 位');
        u.passwordHash = hashPassword(body.password);
        state.users.push(u);
        state.meta.version++; persist();
        return ok(res, { username: u.username });
      }
      if (action === 'update') {
        const u = sanitize(body.user || {});
        const idx = state.users.findIndex(x => x.username === body.username);
        if (idx < 0) return fail(res, 404, '账号不存在');
        state.users[idx] = { ...state.users[idx], ...u, username: body.username };
        if (body.password) {
          if (String(body.password).length < 6) return fail(res, 400, '密码至少 6 位');
          state.users[idx].passwordHash = hashPassword(body.password);
        }
        state.meta.version++; persist();
        // 若改的是自己，更新会话中的角色
        if (body.username === s.username) { s.role = state.users[idx].role; s.realName = state.users[idx].realName; }
        return ok(res, { username: body.username });
      }
      if (action === 'delete') {
        if (body.username === s.username) return fail(res, 400, '不能删除当前登录的自己');
        state.users = state.users.filter(x => x.username !== body.username);
        state.meta.version++; persist();
        return ok(res, {});
      }
      return fail(res, 400, '未知操作');
    }

    // 修改自己的密码
    if (pathname === '/api/change-password' && method === 'POST') {
      const body = await readBody(req);
      const me = (state.users || []).find(u => u.username === s.username);
      if (!me) return fail(res, 404, '账号不存在');
      if (!verifyPassword(body.oldPassword, me.passwordHash)) return fail(res, 400, '旧密码不对');
      if (!body.newPassword || String(body.newPassword).length < 6) return fail(res, 400, '新密码至少 6 位');
      me.passwordHash = hashPassword(body.newPassword);
      state.meta.version++; persist();
      return ok(res, {});
    }

    // 清空日志（仅管理员）
    if (pathname === '/api/logs/clear' && method === 'POST') {
      if (!hasRole(s, 'admin')) return fail(res, 403, '只有管理员可以清空日志');
      state.logs = [];
      state.meta.version++; persist();
      return ok(res, {});
    }

    // 全量导出（仅管理员）
    if (pathname === '/api/export' && method === 'GET') {
      if (!hasRole(s, 'admin')) return fail(res, 403, '只有管理员可以导出数据');
      return ok(res, state);
    }

    // 全量导入（仅管理员）—— 用于从桌面版迁移数据
    if (pathname === '/api/import' && method === 'POST') {
      if (!hasRole(s, 'admin')) return fail(res, 403, '只有管理员可以导入数据');
      const body = await readBody(req);
      let count = 0;
      for (const key of ['products', 'inbound', 'outbound', 'staff', 'locations', 'logs']) {
        if (Array.isArray(body[key])) {
          const idKey = 'id';
          const existing = new Set(state[key].map(x => String(x[idKey])));
          for (const item of body[key]) {
            if (!item || item[idKey] === undefined) continue;
            if (existing.has(String(item[idKey]))) continue;
            state[key].push(item);
            existing.add(String(item[idKey]));
            count++;
          }
        }
      }
      state.meta.version++; persist();
      return ok(res, { imported: count });
    }

    // 退出登录
    if (pathname === '/api/logout' && method === 'POST') {
      sessions.delete(s.token);
      return ok(res, {});
    }

    return fail(res, 404, '接口不存在');
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      handleApi(req, res, url).catch(e => {
        console.error('[API] 处理异常：', e);
        try { fail(res, 500, e.message || '服务器内部错误'); } catch (_) {}
      });
    } else {
      serveStatic(req, res, url.pathname);
    }
  });

  return {
    server,
    port: PORT,
    dataDir: DATA_DIR,
    start() {
      return new Promise((resolve, reject) => {
        const onError = e => { server.removeListener('listening', onListen); reject(e); };
        const onListen = () => { server.removeListener('error', onError); resolve(this); };
        server.once('error', onError);
        server.once('listening', onListen);
        server.listen(PORT, '0.0.0.0');
      });
    },
    stop() {
      return new Promise(resolve => {
        if (!server.listening) return resolve();
        server.close(() => resolve());
      });
    },
    getState() { return state; }
  };
}

module.exports = { createInventoryServer };

// 命令行模式：node server.js [端口]
if (require.main === module) {
  const inst = createInventoryServer();
  inst.start().then(() => {
    console.log('✓ 库存管理系统 Web 服务已启动');
    console.log('  本机访问：http://localhost:' + inst.port);
    console.log('  局域网访问：http://<服务器IP>:' + inst.port);
    console.log('  数据文件：' + require('path').join(inst.dataDir, 'db.json'));
    console.log('  默认账号：admin / admin123（请登录后立即修改）');
  }).catch(e => {
    console.error('✗ 启动失败：' + e.message);
    process.exit(1);
  });
}
