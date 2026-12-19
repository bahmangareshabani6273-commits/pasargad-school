const {json,verify,appwrite,readDB,ROW,DATABASE,TABLE}=require('./_shared');
const empty={students:[],exams:[],grades:[],assignments:[],announcements:[]};
function norm(x){x=x&&typeof x==='object'?x:{};return {students:Array.isArray(x.students)?x.students:[],exams:Array.isArray(x.exams)?x.exams:[],grades:Array.isArray(x.grades)?x.grades:[],assignments:Array.isArray(x.assignments)?x.assignments:[],announcements:Array.isArray(x.announcements)?x.announcements:[]};}
module.exports=async function(req,res){
 try{
  if(req.method==='GET'){
   const data=await readDB();
   if(verify(req)){return json(res,200,{db:norm(data),empty:!data});}
   const code=String(req.query.code||'').trim(); if(!code)return json(res,401,{error:'ورود لازم است.'});
   const db=norm(data);const student=db.students.find(s=>String(s.code).trim()===code);
   if(!student)return json(res,404,{error:'این کد دانش‌آموزی در سامانه ثبت نشده است.'});
   const safe={students:[student],exams:db.exams.filter(x=>!x.target||x.target==='all'||String(x.target)===code),grades:db.grades.filter(x=>String(x.code)===code),assignments:db.assignments.filter(x=>!x.target||x.target==='all'||String(x.target)===code),announcements:db.announcements.filter(x=>!x.target||x.target==='all'||String(x.target)===code)};
   return json(res,200,{db:safe,student});
  }
  if(req.method==='POST'){
   if(!verify(req))return json(res,401,{error:'نشست مدیر معتبر نیست؛ دوباره وارد شوید.'});
   const db=norm(req.body);const raw=JSON.stringify(db);
   if(Buffer.byteLength(raw,'utf8')>16000)return json(res,413,{error:'حجم اطلاعات از ظرفیت ستون data بیشتر شده است. لطفاً اندازه ستون data را افزایش دهید یا اطلاعات قدیمی را پاک‌سازی کنید.'});
   const rowBody={data:{name:'pasargad_db',data:raw},permissions:[]};
   try {
    // اگر ردیف اصلی وجود داشته باشد آن را به‌روزرسانی می‌کنیم.
    await appwrite(`/tablesdb/${DATABASE}/tables/${TABLE}/rows/${ROW}`,{method:'PUT',body:JSON.stringify(rowBody)});
   } catch(updateError) {
    if(updateError.status!==404) throw updateError;
    // بار اول ردیف هنوز وجود ندارد؛ آن را ایجاد می‌کنیم.
    try {
     await appwrite(`/tablesdb/${DATABASE}/tables/${TABLE}/rows`,{method:'POST',body:JSON.stringify({rowId:ROW,...rowBody})});
    } catch(createError) {
     // اگر دو ذخیره هم‌زمان باعث ایجاد ردیف شده باشد، همان ردیف را به‌روزرسانی می‌کنیم.
     if(createError.status===409) await appwrite(`/tablesdb/${DATABASE}/tables/${TABLE}/rows/${ROW}`,{method:'PUT',body:JSON.stringify(rowBody)});
     else throw createError;
    }
   }
   return json(res,200,{ok:true});
  }
  return json(res,405,{error:'Method not allowed'});
 }catch(e){console.error(e);return json(res,e.status||500,{error:e.message||'خطای سرور'});}
};
