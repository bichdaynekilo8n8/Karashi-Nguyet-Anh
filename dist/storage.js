'use strict';
(function(root){
const W=root.World||require('./world').World;
const group=(v,n,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isInteger(x)&&x>=0&&x<=max);
function decode(raw){
 const d=JSON.parse(raw);
 if(d.version!==2||!group([d.mode],1,3)||!group([d.level,d.open],2,2)||d.level>d.open||
 !group([d.xp,d.gold],2,1e6)||!group([d.gear],1,1)||!group([d.forge],1,5)||
 !group([d.kills,d.parries,d.chests],3,2e9)||!group(d.best,3,99999999)||!group(d.badges,3,3)||
 !group(d.items,4,999)||!group(d.stats,2,30)||!group(d.talents,3,5)||!Array.isArray(d.claimed)||
 !d.wins||!Object.values(d.wins).every(x=>Number.isInteger(x)&&x>=0)||!d.prefs?.bindings||
 !group([d.prefs.quality],1,3)||!group([d.prefs.master,d.prefs.sfx,d.prefs.music,d.prefs.ambient],4,100)||
 ![0,30,60,120,144].includes(d.prefs.fps)||![85,100,115].includes(d.prefs.scale))throw Error('Bản lưu không hợp lệ');
 const validKeys=[...Object.keys(W.trials),'story0','story1','story2'];
 if(!d.wins||Object.getPrototypeOf(d.wins)!==Object.prototype||Object.keys(d.wins).some(k=>!validKeys.includes(k))||
    !d.claimed.every(k=>W.quests.some(q=>q[0]===k))||new Set(d.claimed).size!==d.claimed.length||
    ![d.finished,d.sound,d.owned,d.prefs.aim,d.prefs.shake,d.prefs.reduced].every(v=>typeof v==='boolean')||
    d.gear&&!d.owned||[d.stats,d.talents].some(a=>a.reduce((x,y)=>x+y,0)>=W.level(d)))throw Error('Sai dữ liệu nhân vật');
 const s=d.checkpoint;
 if(s&&(!group([s.level],1,2)||s.status!=='playing'||!s.p||!Array.isArray(s.mobs)||!Array.isArray(s.shots)||
 !Array.isArray(s.events)||!Array.isArray(s.p.cool)||!Array.isArray(s.stage?.waves)||!Number.isFinite(s.p.x)||
 !Number.isFinite(s.p.hp)||s.p.hp<=0||s.mobs.length>20||s.shots.length>128||
 s.trial&&!Object.hasOwn(W.trials,s.trial)))throw Error('Điểm lưu bị hỏng');
 if(s){
  const K=root.Karashi||require('./engine').Karashi;
  const ref=K.make(s.level,s.mode,d,s.trial);
  const valid=(obj,base)=>obj&&Object.entries(base).every(([k,v])=>typeof v==='number'?Number.isFinite(obj[k]):typeof v===typeof obj[k]);
  if(!valid(s,ref)||!valid(s.p,ref.p)||!group([s.mode],1,3)||!group([s.wave],1,ref.stage.waves.length-1)||
     !group(s.p.items,4,999)||s.p.items.some((v,i)=>v!==d.items[i])||
     s.p.cool.length!==4||!s.p.cool.every(Number.isFinite)||s.events.length||s.p.x<32||s.p.x>968||
     s.mobs.some(m=>!valid(m,ref.mobs[0]||{})||!['b','r','m','h','a','t','d'].includes(m.type))||
     s.shots.some(b=>!b||![b.x,b.y,b.vx,b.vy,b.r,b.damage].every(Number.isFinite)))throw Error('Sai trạng thái trận');
  s.stage=ref.stage;
 }
 return d;
}
function slots(store,K){
 const key=i=>'karashi.luna.2.'+i;
 const read=k=>{try{return store.getItem(k)}catch{return null}};
 function get(i){
  const raw=read(key(i));
  if(raw){try{return decode(raw)}catch{return decode(read(key(i)+'.bak'))}}
  return i===1?Object.assign(W.fresh(),K.load(store)):W.fresh()
 }
 function put(i,d){
  const k=key(i),old=read(k),next=JSON.stringify(d);decode(next);
  if(old&&old!==next){
   try{decode(old);store.setItem(k+'.bak',old)}catch{store.setItem(k+'.bad',old)}
  }
  store.setItem(k,next);store.setItem('luna.active',i)
 }
 return {get,put,active:[1,2,3].find(i=>String(i)===read('luna.active'))||1,exists:i=>!!read(key(i))||i===1&&!!read('karashi.luna.1')};
}
root.Saves={decode,slots}
})(typeof module==='undefined'?window:module.exports)
