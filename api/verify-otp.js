import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    let saved = await kv.get(`otp:${body.contact}`);
    if (!saved) return res.status(400).json({ ok: false, error: 'OTP ime-expire, tuma nyingine' });
    if (String(saved) !== String(body.otp).trim()) return res.status(400).json({ ok: false, error: 'OTP si sahihi' });
    await kv.del(`otp:${body.contact}`);
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
}
