import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  try {
    const room = (req.query.room || 'shinelyne12').toString();
    const key = `room:${room}`;
    if (req.method === 'GET') {
      let list = await kv.get(key) || [];
      return res.status(200).json({ messages: list });
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') body = JSON.parse(body);
      let list = await kv.get(key) || [];
      list.push({ text: body.text, sender: body.sender || 'Mtu', time: Date.now() });
      if (list.length > 500) list = list.slice(-500);
      // Kaa siku 30
      await kv.set(key, list, { ex: 30 * 24 * 60 * 60 });
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
