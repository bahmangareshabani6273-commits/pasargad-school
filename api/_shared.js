const crypto = require('crypto');

const PROJECT = '6b25857f000dad040e96';
const DATABASE = '6b25872100248da2bb95';
const TABLE = '6b25875b00328f31730b';
const ROW = 'pasargad_main_data';
const ENDPOINT = 'https://fra.cloud.appwrite.io/v1';

function json(res,status,body){
 res.status(status).setHeader('Content-Type','application/json; charset=utf-8').send(JSON.stringify(body));
}

function sign(payload){
 const body=Buffer.from(JSON.stringify(payload)).toString('base64url');
 const sig=crypto.createHmac('sha256',process.env.SESSION_SECRET).update(body).digest('base64url');
 return body+'.'+sig;
}

function verify(req){
 try{
  const h=req.headers.authorization||'';
  const t=h.startsWith('Bearer ')?h.slice(7):'';
  const [body,sig]=t.split('.');
  if(!body||!sig)return false;
  const expected=crypto.createHmac('sha256',process.env.SESSION_SECRET).update(body).digest();
  const actual=Buffer.from(sig,'base64url');
  if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected))return false;
  const p=JSON.parse(Buffer.from(body,'base64url').toString());
  return p.exp>Date.now()&&p.role==='admin';
 }catch{return false;}
}

async function appwrite(path,options={}){
 if(!process.env.APPWRITE_API_KEY)throw new Error('APPWRITE_API_KEY تنظیم نشده است.');
 const r=await fetch(ENDPOINT+path,{
  ...options,
  headers:{
   'Content-Type':'application/json',
   'X-Appwrite-Project':PROJECT,
   'X-Appwrite-Key':process.env.APPWRITE_API_KEY,
   ...(options.headers||{})
  }
 });
 const txt=await r.text();
 let data={};
 try{data=txt?JSON.parse(txt):{};}catch{}
 if(!r.ok){
  const e=new Error(data.message||('Appwrite error '+r.status));
  e.status=r.status;
  throw e;
 }
 return data;
}

async function readDB(){
 try{
  const row=await appwrite(`/tablesdb/${DATABASE}/tables/${TABLE}/rows/${ROW}`);
  const value=row&&row.data&&Object.prototype.hasOwnProperty.call(row.data,'data')?row.data.data:null;
  if(value&&typeof value==='object')return value;
  if(typeof value==='string'){
   try{return JSON.parse(value)}catch{return null}
  }
  return null;
 }catch(e){
  if(e.status===404)return null;
  throw e;
 }
}

module.exports={json,sign,verify,appwrite,readDB,PROJECT,DATABASE,TABLE,ROW};
