import { kv } from '@vercel/kv';
let MEM = global._MEM || {};
global._MEM = MEM;
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  let room = 'general';
  try {
    const u = new URL(req.url, 'http://localhost');
    room = u.searchParams.get('room') || req.query?.room || req.body?.room || 'general';
    room = room.toString().slice(0, 50).replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
  } catch {}
  const kvKey = `shinelyne:room:${room}`;
  try {
    if (req.method === 'GET') {
      let msgs = [];
      try { const d = await kv.get(kvKey); if (d) msgs = d; else msgs = MEM[room] || []; } catch { msgs = MEM[room] || []; }
      return res.status(200).json(msgs);
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
      if (!body?.message) return res.status(400).json({ error: 'no message' });
      let newMsg = { sender: (body.sender || 'Mtu').toString().slice(0, 20), message: body.message.toString().slice(0, 500), timestamp: Date.now() };
      let cur = [];
      try { const e = await kv.get(kvKey); cur = e || MEM[room] || []; } catch { cur = MEM[room] || []; }
      cur.push(newMsg);
      if (cur.length > 300) cur = cur.slice(-300);
      MEM[room] = cur; global._MEM = MEM;
      try { await kv.set(kvKey, cur); await kv.expire(kvKey, 60 * 60 * 24 * 30); } catch (e) { console.log(e.message); }
      return res.status(200).json({ ok: true, total: cur.length });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) { return res.status(500).json({ error: e.message }); }
}
