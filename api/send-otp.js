import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    let contact = (body.contact || '').trim();
    if (!contact) return res.status(400).json({ error: 'Weka Email au Namba' });

    let otp = String(Math.floor(100000 + Math.random() * 900000));
    await kv.set(`otp:${contact}`, otp, { ex: 300 });

    let isEmail = contact.includes('@');
    if (isEmail) {
      let r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'SHINELYNE <onboarding@resend.dev>',
          to: [contact],
          subject: 'SHINELYNE - OTP Yako ni ' + otp,
          html: `<h2>OTP Yako ni: <b>${otp}</b></h2><p>Itatumika kwa dakika 5 tu. Usiimwambie mtu yeyote.</p>`
        })
      });
      if (!r.ok) throw new Error('Email imeshindwa: ' + await r.text());
    } else {
      let phone = contact.replace(/\D/g, '');
      if (phone.startsWith('0')) phone = '255' + phone.slice(1);
      if (!phone.startsWith('255')) phone = '255' + phone;
      let form = new URLSearchParams();
      form.append('username', process.env.AFRICASTALKING_USERNAME || '');
      form.append('to', '+' + phone);
      form.append('message', `SHINELYNE OTP yako ni: ${otp}. Itatumika dakika 5. Usiimwambie mtu.`);
      form.append('from', process.env.AFRICASTALKING_SENDER || 'SHINELYNE');
      let r = await fetch('https://api.africastalking.com/version1/messaging', {
        method: 'POST',
        headers: { 'apiKey': process.env.AFRICASTALKING_API_KEY || '', 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
        body: form.toString()
      });
      if (!r.ok) throw new Error('SMS imeshindwa: ' + await r.text());
    }
    return res.status(200).json({ ok: true, via: isEmail ? 'email' : 'sms' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
