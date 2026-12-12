// bmxMertra online relay.
// One small Node process: serves the game page at "/" and relays race traffic between players on "/live"
// (a secure WebSocket on the same address, so it rides on normal HTTPS port 443 once deployed).
// Rooms of up to 4 riders. The server keeps the shared clock and the lobby; riders simulate themselves.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const PUBLIC_DIR = path.join(__dirname, 'public');
const GAME_FILE = path.join(PUBLIC_DIR, 'index.html');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
const MAPS = ['meadow', 'aztec', 'christmas', 'fy_skatepark', 'fy_christmas'];
const MODES = ['ffa', 'tdm', 'cash', 'ctf'];   // fightyard game modes
const MAX_PLAYERS = 4, MAX_ROOMS = 500, RECONNECT_MS = 25000, MAX_MSG = 2048, MAX_RATE = 60; // msgs per second
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// testing only: add fake network delay to relayed race traffic (milliseconds)
const SIM_LAG = +process.env.SIM_LAG || 0, SIM_JITTER = +process.env.SIM_JITTER || 0;

// libraries the game imports, served locally
const LIBS = {
  '/lib/three.module.js': path.join(__dirname, 'node_modules', 'three', 'build', 'three.module.js'),
  '/lib/cannon-es.js': path.join(__dirname, 'node_modules', 'cannon-es', 'dist', 'cannon-es.js'),
};
const LIB_SWAP = [
  ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', '/lib/three.module.js'],
  ['https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js', '/lib/cannon-es.js'],
];

// ---------------------------------------------------------------- http: the game page + a health check
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (url === '/' || url === '/index.html') {
    fs.readFile(GAME_FILE, 'utf8', (err, html) => {
      if (err) { res.writeHead(500); return res.end('game files missing: put the game folder (index.html, css, js, assets) inside public/'); }
      // load the 3D + physics libraries from this server instead of a public CDN, so everything comes from one address
      for (const [cdn, local] of LIB_SWAP) html = html.split(cdn).join(local);
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
      res.end(html);
    });
    return;
  }
  if (LIBS[url]) {
    return fs.readFile(LIBS[url], (err, buf) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=86400', 'access-control-allow-origin': '*' }); res.end(buf);
    });
  }
  // the rest of the game: css, js and image files from the public folder
  if (/^\/[\w./-]+$/.test(url) && !url.includes('..')) {
    const f = path.join(PUBLIC_DIR, url);
    return fs.readFile(f, (err, buf) => {
      if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
      res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(buf);
    });
  }
  res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found');
});

// ---------------------------------------------------------------- rooms
const rooms = new Map();
const now = () => Date.now();
const clean = (s, n) => String(s || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, n);
function newCode() { for (let i = 0; i < 50; i++) { let c = ''; for (let j = 0; j < 4; j++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]; if (!rooms.has(c)) return c; } return null; }
function roomView(r) {
  return { code: r.code, map: r.map, mode: r.mode || 'ffa', host: r.host, state: r.state,
    players: [...r.players.values()].map(p => ({ id: p.id, name: p.name, slot: p.slot, map: p.map, where: p.where, on: !!p.ws })) };
}
function send(ws, msg) { if (ws && ws.readyState === 1) ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); }
function broadcast(r, msg, exceptId) { const s = JSON.stringify(msg); for (const p of r.players.values()) if (p.id !== exceptId) send(p.ws, s); }
function pushRoom(r) { broadcast(r, { t: 'room', room: roomView(r) }); }
function pickHost(r) {
  const live = [...r.players.values()].filter(p => p.ws).sort((a, b) => a.slot - b.slot);
  const any = [...r.players.values()].sort((a, b) => a.slot - b.slot);
  r.host = (live[0] || any[0] || {}).id || 0;
}
function removePlayer(r, p) {
  r.players.delete(p.id);
  if (!r.players.size) { rooms.delete(r.code); return; }
  if (r.host === p.id) pickHost(r);
  broadcast(r, { t: 'left', id: p.id });
  settle(r); pushRoom(r);
}
function settle(r) { // back to the lobby once nobody is still racing
  if (r.state === 'race' && [...r.players.values()].every(p => p.where !== 'race' || !p.ws)) r.state = 'lobby';
}
function addPlayer(r, ws, name, map) {
  const used = new Set([...r.players.values()].map(p => p.slot));
  let slot = 0; while (used.has(slot)) slot++;
  const p = { id: ++r.nextId, name: name || 'RIDER' + (slot + 1), slot, ws, token: crypto.randomBytes(9).toString('hex'), map, where: 'lobby' };
  r.players.set(p.id, p); return p;
}

// ---------------------------------------------------------------- websocket relay
const wss = new WebSocketServer({ server, path: '/live', maxPayload: MAX_MSG });
wss.on('connection', ws => {
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  let room = null, me = null, bucket = MAX_RATE, last = now();
  const fail = (why) => send(ws, { t: 'err', why });

  ws.on('message', raw => {
    // simple rate limit
    const t = now(); bucket = Math.min(MAX_RATE, bucket + (t - last) * MAX_RATE / 1000); last = t;
    if (bucket < 1) return; bucket--;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;

    if (m.t === 'ping') return send(ws, { t: 'pong', c: m.c, s: now() });

    if (m.t === 'create') {
      if (me) return;
      if (rooms.size >= MAX_ROOMS) return fail('SERVER FULL');
      const code = newCode(); if (!code) return fail('SERVER FULL');
      room = { code, map: MAPS.includes(m.map) ? m.map : 'meadow', mode: 'ffa', host: 0, state: 'lobby', players: new Map(), nextId: 0 };
      rooms.set(code, room);
      me = addPlayer(room, ws, clean(m.name, 12), MAPS.includes(m.map) ? m.map : 'meadow');
      room.host = me.id;
      send(ws, { t: 'joined', id: me.id, token: me.token, room: roomView(room), s: now() });
      return;
    }

    if (m.t === 'join') {
      if (me) return;
      const r = rooms.get(clean(m.code, 4));
      if (!r) return fail('ROOM NOT FOUND');
      // coming back after a reload (track change) or a dropped connection
      const back = m.token && [...r.players.values()].find(p => p.token === m.token);
      if (back) {
        if (back.ws && back.ws !== ws) { try { back.ws.close(4000, 'replaced'); } catch (e) {} }
        clearTimeout(back.dropT); back.ws = ws; back.map = MAPS.includes(m.map) ? m.map : back.map;
        room = r; me = back; if (r.state !== 'race') me.where = 'lobby';
      } else {
        if (r.players.size >= MAX_PLAYERS) return fail('ROOM IS FULL');
        if (r.state === 'race') return fail('RACE IN PROGRESS - TRY AGAIN SOON');
        room = r; me = addPlayer(r, ws, clean(m.name, 12), MAPS.includes(m.map) ? m.map : 'meadow');
      }
      send(ws, { t: 'joined', id: me.id, token: me.token, room: roomView(room), s: now() });
      pushRoom(room);
      return;
    }

    if (!me || !room) return;
    switch (m.t) {
      case 'map':   // host picks the track
        if (room.host !== me.id || room.state !== 'lobby' || !MAPS.includes(m.map)) return;
        room.map = m.map; pushRoom(room); break;
      case 'mode':  // host picks the fightyard mode
        if (room.host !== me.id || room.state !== 'lobby' || !MODES.includes(m.mode)) return;
        room.mode = m.mode; pushRoom(room); break;
      case 'where': // what this rider currently has loaded and which screen they're on
        if (MAPS.includes(m.map)) me.map = m.map;
        if (m.where === 'lobby' || m.where === 'race') me.where = m.where;
        settle(room); pushRoom(room); break;
      case 'start': {
        if (room.host !== me.id || room.state !== 'lobby') return;
        const live = [...room.players.values()].filter(p => p.ws);
        if (live.some(p => p.map !== room.map || p.where !== 'lobby')) return fail('WAITING FOR EVERYONE TO LOAD THE TRACK');
        room.state = 'race';
        const at = now() + 4500;
        for (const p of live) p.where = 'race';
        broadcast(room, { t: 'go', at, map: room.map, mode: room.mode || 'ffa', riders: live.map(p => ({ id: p.id, slot: p.slot, name: p.name })) });
        pushRoom(room); break;
      }
      case 's':     // rider state, ~30 per second: relay to everyone else
      case 'e':     // race events: items, box pickups, finishing
        m.id = me.id;
        if (SIM_LAG) { const r0 = room, id = me.id; setTimeout(() => broadcast(r0, m, id), SIM_LAG + Math.random() * SIM_JITTER); }
        else broadcast(room, m, me.id);
        break;
      case 'leave':
        removePlayer(room, me); room = null; me = null; break;
    }
  });

  ws.on('close', () => {
    if (!me || !room || me.ws !== ws) return;
    const r = room, p = me; p.ws = null;   // host keeps the crown while reloading for a track change
    settle(r); pushRoom(r);
    p.dropT = setTimeout(() => { if (!p.ws && r.players.get(p.id) === p) removePlayer(r, p); }, RECONNECT_MS);
  });
});

// drop dead connections
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch (e) {} } }, 20000);

server.listen(PORT, () => console.log(`bmxMertra relay listening on :${PORT}`));
