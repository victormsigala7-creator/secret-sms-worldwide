export default async function handler(req,res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method==='OPTIONS') return res.status(200).end();
  if(req.method!=='POST') return res.status(200).json({error:'POST only'});

  try{
    let body={};
    try{ body = typeof req.body==='string' ? JSON.parse(req.body) : (req.body||{}); }catch(e){}
    const contact = (body.contact || body.email || body.phone || '').toString().trim();
    if(!contact) return res.status(200).json({success:false, error:'Weka Email au Namba'});
    const otp = Math.floor(100000+Math.random()*900000).toString();
    const isEmail = contact.includes('@');

    // Hifadhi OTP - jaribu KV, kama haipo weka memory
    try{ const {kv}=await import('@vercel/kv'); await kv.set(`otp:${contact}`,otp,{ex:300}); }
    catch(e){ globalThis._otp=globalThis._otp||{}; globalThis._otp[contact]=otp; }

    if(isEmail){
      if(!process.env.RESEND_API_KEY) return res.status(200).json({success:false, error:'RESEND_API_KEY haipo Vercel - weka kwanza'});
      const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Authorization':`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:'SHINELYNE <onboarding@resend.dev>',to:[contact],subject:'SHINELYNE OTP Yako',html:`<h1>${otp}</h1><p>OTP yako ni <b>${otp}</b></p>`})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok) return res.status(200).json({success:false, error:'Email imeshindwa: '+(d.message||'Resend error')});
      return res.status(200).json({success:true, message:'OTP imetumwa Email'});
    } else {
      let phone=contact.replace(/\s/g,'');
      if(phone.startsWith('0')) phone='+255'+phone.slice(1);
      if(phone.startsWith('255')) phone='+'+phone;
      if(!process.env.AFRICASTALKING_API_KEY) return res.status(200).json({success:false, error:'AFRICASTALKING_API_KEY haipo Vercel'});
      const p=new URLSearchParams(); p.append('username',process.env.AFRICASTALKING_USERNAME||'shinelyneapp'); p.append('to',phone); p.append('message',`SHINELYNE OTP yako ni ${otp}`);
      if(process.env.AFRICASTALKING_SENDER) p.append('from',process.env.AFRICASTALKING_SENDER);
      const r=await fetch('https://api.africastalking.com/version1/messaging',{method:'POST',headers:{'apiKey':process.env.AFRICASTALKING_API_KEY,'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:p.toString()});
      await r.text().catch(()=>{});
      return res.status(200).json({success:true, message:'OTP imetumwa SMS '+phone});
    }
  }catch(err){ return res.status(200).json({success:false, error:'Server: '+err.message}); }
}
