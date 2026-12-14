'use strict';
const Cloud=(()=>{
 const {url,key}=window.cloudConfig||{};
 let session,refreshing;
 const name='luna.session.'+url;
 function remember(s){
  session=s;
  try{if(s)sessionStorage.setItem(name,JSON.stringify(s));else sessionStorage.removeItem(name)}catch{}
 }
 const hash=new URLSearchParams(location.hash.slice(1));
 let recovery=false;
 if(url){
  try{session=JSON.parse(sessionStorage.getItem(name))}catch{}
  if(hash.has('access_token')&&hash.has('refresh_token')){
   remember({access_token:hash.get('access_token'),refresh_token:hash.get('refresh_token')});
   recovery=hash.get('type')==='recovery';history.replaceState(null,'',location.pathname)
  }
 }
 async function api(path,body,auth=false,method=body?'POST':'GET',retry=true){
  if(!url)throw Error('Chưa cấu hình Supabase');
  const owner=session;
  const headers={apikey:key,'Content-Type':'application/json'};
  if(auth){
   if(!owner)throw Error('Cần đăng nhập');
   headers.Authorization='Bearer '+owner.access_token
  }
  const request=()=>fetch(url+path,{method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)});
  let res;
  try{res=await request()}catch(e){
   if(method!=='GET'||owner!==session)throw e;
   res=await request()
  }
  if(auth&&owner!==session)throw Error('Phiên đã đổi');
  if(res.status===401&&auth&&retry){
   refreshing??=api('/auth/v1/token?grant_type=refresh_token',{refresh_token:owner.refresh_token}).finally(()=>refreshing=null);
   const updated=await refreshing;
   if(owner!==session)throw Error('Đăng nhập lại');
   remember(updated);return api(path,body,true,method,false)
  }
  if(res.status===409)throw Error('Xung đột phiên bản. Dùng So sánh với đám mây trước khi chọn bản giữ lại.');
  if(!res.ok)throw Error('Supabase '+res.status+' · Kiểm tra tài khoản và cấu hình');
  return res.status===204?null:res.json()
 }
 async function account(action,email,password){
  if(action==='logout'){try{await api('/auth/v1/logout',{},true)}finally{remember(null)}return}
  if(action==='reset'){await api('/auth/v1/user',{password},true,'PUT');return}
  const path={login:'token?grant_type=password',register:'signup',recover:'recover'}[action];
  const result=await api('/auth/v1/'+path,action==='recover'?{email}:{email,password});
  if(result?.access_token)remember(result)
 }
 async function pull(n){
  const [row]=await api('/rest/v1/save_slots?select=revision,payload&slot=eq.'+n,undefined,true);
  return row?{rev:row.revision,data:Saves.decode(JSON.stringify(row.payload))}:null
 }
 const push=(n,expected,data)=>api('/rest/v1/rpc/save_game',{n,expected,doc:data},true);
 return {enabled:!!url,logged:()=>!!session,account,push,pull,recovery}
})();
