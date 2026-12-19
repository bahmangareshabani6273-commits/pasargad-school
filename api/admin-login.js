const {json,sign}=require('./_shared');

module.exports=async function(req,res){
 if(req.method!=='POST')return json(res,405,{error:'Method not allowed'});
 if(!process.env.ADMIN_PASSWORD||!process.env.SESSION_SECRET)
  return json(res,500,{error:'تنظیمات محرمانه مدیر در Vercel کامل نشده است.'});
 const password=String((req.body||{}).password||'');
 const a=Buffer.from(password),b=Buffer.from(process.env.ADMIN_PASSWORD);
 if(a.length!==b.length||!require('crypto').timingSafeEqual(a,b))
  return json(res,401,{error:'رمز عبور مدیر اشتباه است.'});
 return json(res,200,{token:sign({role:'admin',exp:Date.now()+12*60*60*1000})});
};
