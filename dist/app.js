'use strict';
(()=>{
const $=id=>document.getElementById(id);
const K=window.Karashi;
const hidden=(id,v)=>{$(id).hidden=v};
const text=(id,v)=>{let e=$(id);if(e.textContent!==String(v))e.textContent=v};
const number=n=>n.toLocaleString('vi-VN');
const systemReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let storage;try{storage=localStorage;}catch{}
const slots=Saves.slots(storage,K);
let slot=slots.active,data,blocked=false,revision=0,reduced,codes,keys,capture,pad='',freeze=0;
try{data=slots.get(slot)}catch{data=World.fresh();blocked=true}

let s=null,paused=false,dialogKind='',soundEngine,shake=0,fx=[],toastTime=0,anim=0;
let pressed={},held={},pointers=new Map(),keyboard=new Set();
const panel=$('panel'),modes=['Dễ','Thường','Khó','Ác mộng'];
const actions=[...document.querySelectorAll('[data-input]')];
const playing=()=>!!s&&s.status==='playing'&&!paused&&!panel.open;
function apply(){
 ({keys,codes}=Input.mapping(data.prefs.bindings));capture=null;
 reduced=systemReduced||data.prefs.reduced;
 document.documentElement.style.fontSize=data.prefs.scale+'%';
 Art.options(data.prefs.quality,reduced);
 if(s)s.p.aim=data.prefs.aim;
 $('keyHints').textContent=['left','right','jump','attack','guard','heavy','dash','burst','pause'].map(k=>codes[k].replace('Key','')+' '+Input.labels[k]).join('　 ')
}
let syncTimer,linked=false,syncing=false,pending=false;
function unlink(){clearTimeout(syncTimer);linked=false;revision=0;pending=false}
async function sync(){
 if(!linked||!Cloud.logged())return;
 if(syncing){pending=true;return}
 const source=data,n=slot;
 syncing=true;
 try{
   const rev=await Cloud.push(n,revision,source);
   if(source===data&&linked){revision=rev;text('saveText','Ô '+slot+' · Đã đồng bộ')}
 }catch(err){
   if(source===data){linked=false;text('saveText','Chỉ lưu cục bộ · Kiểm tra đồng bộ');if(playing())toast('Chưa đồng bộ. Kiểm tra hồ sơ.')}
 }finally{
   syncing=false;if(pending){pending=false;sync()}
 }
}
function persist(){
 if(blocked)return;
 if(s?.status==='playing'){
  data.checkpoint=structuredClone(s);data.checkpoint.events=[];
  data.items=[...s.p.items]
 }
 try{slots.put(slot,data);if(linked){clearTimeout(syncTimer);syncTimer=setTimeout(sync,1600)}text('saveText','Ô '+slot+' · Đã lưu cục bộ')}
 catch{text('saveText','Lỗi lưu · Chỉ chơi tạm thời')}
}
setInterval(()=>{if(playing())persist()},10000);
window.addEventListener('pagehide',()=>{if(playing())persist()});
function audio(){
  if(!data.sound)return;
  try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!soundEngine)soundEngine=new AC();if(soundEngine.state==='suspended')soundEngine.resume().catch(()=>{});}catch{}
}
function note(hz,end,duration=.13,vol=.053,style='sine',delay=0){
  if(!data.sound||!soundEngine)return;vol*=data.prefs.master*data.prefs.sfx/10000;if(!vol)return;
  const c=soundEngine,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=style;
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration+.01);
}
function chime(){note(494,494,.4,.08);note(740,740,.33,.055,'sine',.07)}
function soundIcon(){
  $('sound').classList.toggle('silent',!data.sound);
  $('sound').title=data.sound?'Tắt âm thanh':'Bật âm thanh';$('sound').setAttribute('aria-label',$('sound').title);
}
$('sound').onclick=()=>{data.sound=!data.sound;persist();soundIcon();audio();chime()};
if(!document.fullscreenEnabled||!$('game').requestFullscreen)hidden('full',true);
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen()}catch{hidden('full',true)}};
document.addEventListener('fullscreenchange',()=>{let name=document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình';$('full').title=name;$('full').setAttribute('aria-label',name);size()});
function resetKeys(){capture=null;pad='';held={};pressed={};pointers.clear();keyboard.clear();actions.forEach(b=>b.classList.remove('pressed'));}
function collect(){
  const previous=held;held={};
  for(const code of keyboard)held[keys[code]]=true;
  if(pad)for(const key of pad.split(" "))held[key]=true;
  for(const key of pointers.values())held[key]=true;
  for(const key in held)if(!previous[key])pressed[key]=true;
  for(const b of actions)b.classList.toggle('pressed',!!held[b.dataset.input]);
}
for(const b of actions){
  b.addEventListener('pointerdown',e=>{
    if(!playing()||e.button!==0)return;e.preventDefault();audio();
    if(b.dataset.input==='burst'&&s.p.energy<100)toast('Nội lực chưa đầy. Đánh trúng để tích thêm.',1.4);
    try{b.setPointerCapture(e.pointerId)}catch{}pointers.set(e.pointerId,b.dataset.input);collect();
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{pointers.delete(e.pointerId);collect()});
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
window.addEventListener('mousedown',e=>{
 if(!playing()||e.target.closest('button')||![0,2].includes(e.button))return;
 e.preventDefault();pointers.set('mouse'+e.button,e.button?'guard':'attack');collect()
});
window.addEventListener('mouseup',e=>{pointers.delete('mouse'+e.button);collect()});
window.addEventListener('contextmenu',e=>{if(playing())e.preventDefault()});
window.addEventListener('keydown',e=>{
  if(capture&&dialogKind==='keys'){
   e.preventDefault();
   if(e.code==='Escape'){capture=null;bindings();return}
   if(!/^(Key[A-Z]|Digit[0-9]|Shift(Left|Right)|Space|Tab|Arrow(Up|Down|Left|Right))$/.test(e.code))return;
   const other=Object.keys(codes).find(k=>codes[k]===e.code);
   if(other)data.prefs.bindings[other]=codes[capture];
   data.prefs.bindings[capture]=e.code;apply();persist();bindings();return
  }
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(panel.open)return;
  if(e.code==='Escape'||keys[e.code]==='pause'){
    if(playing()&&!e.repeat){e.preventDefault();pause();}return;
  }
  if(!s&&(e.code==='Enter'||e.code==='Space')&&document.activeElement===document.body){e.preventDefault();continueGame();return;}
  if(!e.repeat&&['bag','tree','map'].includes(keys[e.code])){
    e.preventDefault();if(playing())pause();
    if(keys[e.code]==='map')maps();else camp(keys[e.code]);return
  }
  if(!(e.code in keys)||!playing())return;
  e.preventDefault();if(e.repeat)return;
  if(keys[e.code]==='burst'&&s.p.energy<100)toast('Đánh trúng để tích đầy nội lực.',1.2);
  keyboard.add(e.code);collect();
});
window.addEventListener('keyup',e=>{keyboard.delete(e.code);collect()});
function scene(){
 if(!s)return -1;
 if(s.trial==='plus')return Math.floor(s.wave/2);
 if(s.trial==='dungeon')return s.wave;
 if(s.mobs.some(m=>m.boss))return 2;
 return s.level
}
function size(){Art.layout(scene());Art.draw(s,anim,fx,0);Art.wind(anim)}
window.addEventListener('resize',size);
function close(){if(panel.open)panel.close();dialogKind='';resetKeys();}
function button(label,fn,primary=false){
  let b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.onclick=()=>{audio();fn()};$('buttons').appendChild(b);return b;
}
function dialog(kind,kicker,title,html){
  capture=null;
  dialogKind=kind;resetKeys();text('eyebrow',kicker);text('heading',title);$('details').innerHTML=html;$('buttons').replaceChildren();if(!panel.open)panel.showModal();
}
function finishDialog(){let b=$('buttons').querySelector('button');if(b)b.focus({preventScroll:true});panel.scrollTop=0;}
function home(){
  apply();
  close();paused=false;s=null;fx=[];shake=0;toastTime=0;
  for(const id of ['pause','hud','touch','keyHints','skills','toast'])hidden(id,true);
  for(const id of ['home','crest'])hidden(id,false);
  text('goText',data.checkpoint?'Tiếp tục trận đấu':data.finished?'Chơi lại hành trình':data.level?'Tiếp tục':'Bắt đầu');
  text('high',number(data.best.reduce((a,b)=>a+b,0)));soundIcon();size();text('saveText',blocked?'Lỗi ô lưu · Chọn hồ sơ khác':'Ô '+slot+' · Cấp '+World.level(data)+' · '+data.gold+' bạc');
}
function maps(){
  dialog('maps','Hành trình','Chọn màn','<div class="small">Độ khó</div><div class="modes"></div><div class="chapters"></div>');
  const difficulties=panel.querySelector('.modes');
  for(const [i,name] of modes.entries()){
    let b=document.createElement('button');b.textContent=name;
    b.setAttribute('aria-pressed',String(data.mode===i));
    b.onclick=()=>{data.mode=i;persist();[...difficulties.children].forEach((child,j)=>child.setAttribute('aria-pressed',String(i===j)));chime()};difficulties.appendChild(b);
  }
  K.stages.forEach((stage,i)=>{
    const b=document.createElement('button');b.disabled=i>data.open;
    b.innerHTML='<b>'+['I','II','III'][i]+'. '+stage.name+'</b><span>'+(b.disabled?'Chưa mở':data.best[i]?('★'.repeat(data.badges[i])+' · '+number(data.best[i])):'Chưa qua')+'</span>';
    b.onclick=()=>start(i);panel.querySelector('.chapters').appendChild(b);
  });
  button('Thử thách & nhiệm vụ',trials,true);
  button('Quay lại',s?pause:close);finishDialog();
}
function help(){
  const during=!!s;
  dialog('help','Bí kíp của Karashi','Cách chơi',
    '<p>Diệt hai đợt bóng đen ở mỗi khu rồi hạ Quỷ Trăng trên đỉnh núi.</p>'+
    '<p>Giữ chuột trái để liên kích, chuột phải để đỡ. Đỡ trong 0,18 giây trước khi trúng để phản đòn. Đánh ngay sau khi né chuẩn hoặc phản đòn để tăng sát thương.</p>'+
    '<p>'+Object.keys(codes).map(k=>codes[k].replace('Key','')+' · '+Input.labels[k]).join(' / ')+'</p>'+
    '<p>Nguyệt quang đánh thẳng, Hỏa ấn gây bỏng, Tĩnh tâm hồi máu, Lôi chấn làm choáng. Tích đầy nội lực để dùng Nguyệt Trảm.</p>'+
    '<p>Hoàn thành màn sẽ hồi đầy máu và mở màn tiếp theo. Giữ được 40 hoặc 75 máu để nhận thêm sao.</p>');
  button('Đã hiểu',during?pause:close,true);finishDialog();
}
function pause(){
  if(!s||s.status!=='playing')return;paused=true;resetKeys();persist();
  dialog('pause',s.stage.name+' · '+modes[s.mode],'Tạm dừng','<p>'+number(s.score)+' điểm · '+s.p.hp+' máu</p>');
  button('Tiếp tục',resume,true);button('Hành trang',camp);button('Cài đặt',settings);button('Chơi lại màn',()=>start(s.level,s.trial));button('Về menu',home);finishDialog();
}
function resume(){close();paused=false;last=performance.now();acc=0;audio()}
function interrupt(){resetKeys();if(playing())pause();}
window.addEventListener('blur',interrupt);document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
panel.addEventListener('cancel',e=>{e.preventDefault();if(dialogKind==='pause')resume();else if(s?.status==='playing')pause();else if(s)home();else close()});
function toast(msg,life=2.8){text('toast',msg);hidden('toast',false);toastTime=life;}
function continueGame(){
 const cp=data.checkpoint;
 if(cp)start(cp.level,cp.trial,cp);else start(data.finished?0:data.level)
}
function start(i,trial='',cp=null){
  if(!trial&&(i<0||i>data.open))return;
  if(blocked){selectSlot();return}
  if(!cp&&data.checkpoint&&!confirm('Bắt đầu lại và thay điểm lưu đang có?'))return;
  close();audio();chime();paused=false;fx=[];shake=0;
  lesson=0;freeze=0;s=cp?structuredClone(cp):K.make(i,data.mode,data,trial);s.p.aim=data.prefs.aim;persist();hidden('home',true);hidden('crest',true);
  for(const id of ['pause','hud','touch','keyHints','skills'])hidden(id,false);
  $('heroTitle').textContent='Karashi · '+World.level(data);
  hidden('boss',i!==2);hidden('combo',true);hidden('toast',true);
  last=performance.now();acc=0;size();hud();handle();
}
function outcome(){
  let won=s.status==='won',lastStage=s.level===2;
  const stats=number(s.score)+' điểm · Liên kích cao nhất ×'+s.bestCombo;
  data.checkpoint=null;data.items=[...s.p.items];
  let prize=World.reward(data,s);K.finish(s,data);
  if(won&&s.kills>0&&s.trial!=='train'){
    const roll=Math.random(),drop=roll<.25?0:roll<.4?1:roll<.5?2:roll<.55?3:-1;
    if(drop>=0&&data.items[drop]<999){data.items[drop]++;prize+=' · +1 '+World.items[drop]}
  }
  persist();
  if(s.trial){
    dialog('trial',s.stage.name,won?'Hoàn thành':'Chưa đạt','<p>'+stats+' · '+Math.round(s.damage/s.elapsed)+' DPS</p><p>'+(prize||World.trials[s.trial][1])+'</p>');
    button('Thử lại',()=>start(s.level,s.trial));button('Thử thách',()=>{home();trials()})
  }else if(won){
    let stars=1+(s.p.hp>=40)+(s.p.hp>=75);
    dialog('won',s.stage.name+' · '+modes[s.mode],lastStage?'Trăng lại sáng':'Vượt màn!',
      '<div class="stars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div><p>'+prize+'</p><p>'+stats+'</p><p>'+
      (lastStage?'Quỷ Trăng đã tan biến. Karashi bước xuống núi khi bình minh vừa lên.':'Đã mở '+K.stages[s.level+1].name+'. Hồi đầy máu khi vào màn tiếp theo.')+'</p>');
    if(!lastStage)button('Vào '+K.stages[s.level+1].name,()=>start(s.level+1),true);
    else button('Chơi lại hành trình',()=>start(0),true);
    button('Chọn màn',()=>{home();maps()});
  }else{
    dialog('lost',s.stage.name+' · '+modes[s.mode],'Thử lại nhé!', '<p>'+stats+'</p><p>'+
      (s.level===0?'Giữ đánh khi đến gần. Nhảy qua hoặc lướt xuyên đòn lúc thấy dấu chấm than.':s.level===1?'Áp sát cung thủ trước. Lướt khi đường ngắm hiện ra.':'Chờ Quỷ Trăng lao qua rồi phản công. Nhảy để né vòng tím.')+'</p>');
    button('Thử lại màn này',()=>start(s.level),true);
    button('Chọn độ khó',()=>{home();maps()});
  }
  button('Về menu',home);finishDialog();
}
let lesson=0;
function hud(){
  if(!s.trial&&!data.best[0]&&!s.level&&lesson<3){
    if(!lesson&&Math.abs(s.p.x-450)>50){lesson++;toast('Giữ Đánh hoặc chuột trái khi đến gần',2)}
    if(lesson===1&&s.damage){lesson++;toast('Thử Lướt để né hoặc Đỡ ngay trước đòn đánh',2)}
    if(lesson===2&&(s.p.dash||s.p.guard)){lesson++;toast('Dùng kỹ năng trên thanh bên dưới',1.8)}
  }
  const p=s.p;
  if(p.hp<.36*p.maxHP&&p.items[0]&&!p.itemCD)text('itemHint',codes.item0.replace('Digit','')+' · Hồi máu ×'+p.items[0]);
  else text('itemHint','');
  text('hp',p.hp+' / '+p.maxHP);$('health').style.width=(100*p.hp/p.maxHP)+'%';
  $('chakra').style.width=p.chakra+'%';$('stamina').style.width=p.stamina+'%';
  for(let i=0;i<4;i++){
    const [name,cost]=World.spells[i];
    text('skill'+i,codes['spell'+i].replace('Key','')+'  '+(p.cool[i]?p.cool[i].toFixed(1)+'s':name));
    $('skill'+i).classList.toggle('dim',!!p.cool[i]||p.chakra<cost)
  }
  text('objective',s.trial==='train'?Math.round(s.damage/Math.max(.1,s.elapsed))+' DPS  ·  '+s.damage+'/350':s.trial==='explore'?s.seals+'/3 ấn bạc':p.counter?'Phản kích!':p.shield?'Hộ thân '+p.shield.toFixed(1)+'s':'Cấp '+p.rank+' · '+data.xp+' EXP');
$('charge').style.width=p.energy+'%';
  $('charge').parentElement.classList.toggle('ready',p.energy>=100);
  $('nova').classList.toggle('ready',p.energy>=100);$('rush').classList.toggle('cooling',p.dc>0);
  text('energy',p.energy===100?'Tuyệt kỹ sẵn sàng':'Nội lực: '+p.energy+'%');
  text('cool',p.dc?'Lướt: '+p.dc.toFixed(1)+' s':'Lướt: OK');
  text('area',s.stage.name);text('wave',s.limit?Math.ceil(Math.max(0,s.limit-s.elapsed))+' s':'Đợt '+(s.wave+1)+' / '+s.stage.waves.length);text('score',number(s.score));
  const boss=s.mobs.find(m=>m.boss);hidden('boss',!boss);
  if(boss){
    text('phase','Pha '+(boss?boss.phase:2));$('bossbar').style.width=(boss?100*boss.hp/boss.max:0)+'%';
  }
  hidden('combo',s.combo<3);text('combo',s.combo+' liên kích');
}
function handle(){
  for(const e of s.events){
    if(e.type==='wave'){
      if(s.wave){size();persist()}
      toast(s.trial?s.stage.tag:!data.best[0]&&!s.level&&!s.wave?'Di chuyển bằng A / D hoặc nút mũi tên':s.wave?'Đợt '+(s.wave+1)+' · '+s.stage.name:s.level===0?'Giữ Đánh khi áp sát · Lướt qua vùng đỏ':s.level===1?'Lướt qua đường ngắm của cung thủ':'Né vạch đỏ và vòng tím rồi phản công',s.wave?1.25:3.6);
    }
    if(e.type==='seal'){toast(s.seals===3?'Gặp người gác đèn':'Đã nhặt ấn bạc · '+s.seals+'/3',1);chime()}
    if(['perfect','parry','cast','heal'].includes(e.type)){
      if(e.type==='parry'||e.type==='perfect')toast(e.type==='parry'?'Phản đòn!':'Né hoàn hảo!',.55);
      note([780,330,620,950][e.i]||880,180,.28,.07,'triangle');
      fx.push({...e,life:.36,max:.36,dx:0,dy:0,col:e.color||'#abffde',ring:true})
    }
    if(e.type==='hit'||e.type==='hurt'||e.type==='ko'||e.type==='burst'||e.type==='ring'||e.type==='dash'){
      const hurt=e.type==='hurt',burst=e.type==='burst',col=hurt?'#ff8161':burst?'#c1faff':e.type==='ring'?'#eab1ff':'#ffdd96';
      if(burst&&!reduced)freeze=.065;
      if(!reduced&&data.prefs.shake)shake=Math.max(shake,burst?9:hurt?6:2);
      for(let i=0;fx.length<64*(1+data.prefs.quality)&&i<(reduced?2:burst?65:e.type==='ko'?20:8);i++){
        const life=.16+Math.random()*.43;
        fx.push({x:e.x,y:e.y,dx:(Math.random()-.5)*(burst?900:288),dy:(Math.random()-.7)*288,col,life,max:life,r:Math.random()*3+1});
      }
      if(e.amount)fx.push({x:e.x,y:e.y-38,dx:0,dy:-92,col,life:.56,max:.56,label:(hurt?'−':e.critical?'✦ ':'')+e.amount});
      if(hurt)note(150,47,.2,.1,'triangle');else if(burst)note(1250,55,.55,.14,'triangle');else if(e.type==='hit')note(560,110,.11,.055,'triangle');
      else if(e.type==='dash')note(445,92,.14,.035,'triangle');
    }
    if(e.type==='slash')note(226,82,.1,.027,'sawtooth');
    if(e.type==='jump')note(160,380,.13,.04,'triangle');
    if(e.type==='phase'){toast('Pha 2 · Cẩn thận loạt đạn tím!',1.3);note(230,50,.43,.12,'triangle');}
    if(e.type==='win'||e.type==='lose'){
      (e.type==='win'?[392,494,587,784]:[330,294,220,165]).forEach((v,i)=>note(v,v,.49,.11,'sine',i*.12));
      hud();outcome();
    }
  }
  s.events.length=0;
}
let last=performance.now(),acc=0,paint=0;
function tick(time){
  if(data.prefs.fps&&time-paint<1000/data.prefs.fps-.6){requestAnimationFrame(tick);return}
  paint=time;
  if(playing()){
   const next=Input.gamepad();if(pad!==next){pad=next;collect();if(pressed.pause)pause()}
  }
  if(freeze>0){freeze-=(time-last)/1000;last=time;requestAnimationFrame(tick);return}
  Music.tick(soundEngine,data,s,paused);
  const dt=Math.min(.1,Math.max(0,(time-last)/1000));last=time;
  if(!paused&&(!s||s.status==='playing'))anim+=dt;
  if(playing()){
    acc+=dt;
    while(acc>=1/60&&playing()){
      K.step(s,held,pressed,1/60);pressed={};handle();acc-=1/60;
    }
    if(toastTime>0){toastTime-=dt;if(toastTime<=0)hidden('toast',true);}
    for(const f of fx){f.life-=dt;f.x+=f.dx*dt;f.y+=f.dy*dt;if(!f.label)f.dy+=400*dt;}
    let count=0;for(const f of fx)if(f.life>0)fx[count++]=f;fx.length=count;shake=Math.max(0,shake-dt*38);
    hud();Art.draw(s,anim,fx,shake);
  }
  if(!reduced&&!paused&&(!s||s.status==='playing'))Art.wind(anim);
  requestAnimationFrame(tick);
}
function credits(){
 dialog('credits','Definitive Edition · 2.0','Nguyệt Ảnh','<p>Sản xuất bởi <strong>Jiko Vortex</strong></p><p>© 2026 Jiko Vortex. All rights reserved.</p>');
 button('Đóng',close);finishDialog()
}
function selectSlot(){
 dialog('slots','Lưu trên thiết bị','Chọn hồ sơ','<p>Ô trống bắt đầu hành trình mới. Ô đã chơi giữ nguyên tiến trình.</p>');
 for(let i=1;i<=3;i++){
  try{
   const d=slots.get(i);
   button('Ô '+i+' · '+(slots.exists(i)?'Cấp '+World.level(d)+' · '+(d.checkpoint?.stage.name||K.stages[d.level].name):'Trò chơi mới'),()=>{
    slot=i;data=d;blocked=false;unlink();home();persist()
   },i===slot)
  }catch{button('Ô '+i+' bị hỏng',()=>{}).disabled=true}
 }
 button('Tài khoản & đồng bộ',account);button('Quay lại',close);finishDialog()
}
function account(){
 const logged=Cloud.logged();
 dialog('account','Hồ sơ '+slot,'Đồng bộ',Cloud.enabled?
 '<p id="message" role="status"></p>'+(logged?'':'<input id="email" type="email" placeholder="Email" autocomplete="email">')+
 '<input id="pass" type="password" placeholder="Mật khẩu" autocomplete="off">':
 '<p>Đang chơi khách. Tự lưu trên thiết bị. Cần cấu hình Supabase để đồng bộ.</p>');
 function task(title,fn){
  button(title,async()=>{
   const message=$('message'),controls=[...$('buttons').children];
   controls.forEach(b=>b.disabled=true);message.textContent='Đang xử lý…';
   try{await fn()}catch(e){message.textContent=e.message}
   finally{controls.forEach(b=>b.disabled=false)}
  })
 }
 if(Cloud.enabled){
  if(logged){
   task('Tải ô '+slot+' từ đám mây',async()=>{
    const n=slot,r=await Cloud.pull(n);
    if(n!==slot||dialogKind!=='account')return;
    if(!r)throw Error('Ô đám mây còn trống');
    if(confirm('Thay ô hiện tại bằng bản cấp '+World.level(r.data)+'?')){
     slots.put(n,r.data);unlink();data=r.data;revision=r.rev;linked=true;blocked=false;home()
    }else text('message','Đã hủy')
   });
   task('So sánh với đám mây',async()=>{
    const n=slot,source=data,r=await Cloud.pull(n);
    if(!r)throw Error('Ô đám mây còn trống');
    if(n!==slot||source!==data||dialogKind!=='account')return;
    const describe=d=>'cấp '+World.level(d)+' · '+d.xp+' EXP · '+d.gold+' bạc';
    text('message','Máy này '+describe(data)+' / Đám mây '+describe(r.data)+' (v'+r.rev+')');
    if(!blocked&&confirm('Máy này '+describe(data)+' / Đám mây '+describe(r.data)+'. Dùng bản trên máy để THAY bản đám mây?')){
     clearTimeout(syncTimer);const v=await Cloud.push(n,r.rev,data);
     if(source===data){revision=v;linked=true;text('message','Đã đồng bộ phiên bản '+v)}
    }
   });
   task('Lưu lên đám mây',async()=>{
    if(blocked)throw Error('Ô lưu bị hỏng');
    if(syncing)throw Error('Đang đồng bộ');
    clearTimeout(syncTimer);const n=slot,source=data;
    const rev=await Cloud.push(n,revision,source);
    if(source===data&&n===slot){revision=rev;linked=true;text('message','Đã lưu phiên bản '+rev)}
   });
   task('Đặt mật khẩu mới',async()=>{
    if($('pass').value.length<8)throw Error('Nhập ít nhất 8 ký tự');
    await Cloud.account('reset','',$('pass').value);account();text('message','Đã đổi mật khẩu')
   });
   task('Đăng xuất',async()=>{try{await Cloud.account('logout')}finally{unlink();account()}})
  }else for(const [id,name] of Object.entries({login:'Đăng nhập',register:'Đăng ký',recover:'Gửi email khôi phục'})){
   task(name,async()=>{
    await Cloud.account(id,$('email').value.trim(),$('pass').value);
    unlink();account();text('message',Cloud.logged()?'Đã đăng nhập. Hãy tải ô đã có trước khi ghi đè.':'Kiểm tra hộp thư của bạn.')
   })
  }
 }
 button('Quay lại',selectSlot);finishDialog()
}
function trials(){
 dialog('trials','Ngoại truyện · '+modes[data.mode],'Thử thách','<p>Vượt màn chính để mở thêm thử thách. Lần thắng tiếp theo nhận ⅓ thưởng.</p>');
 for(const [id,[name,tag,gate]] of Object.entries(World.trials)){
  const locked=gate===3?!data.finished:data.open<gate;
  const b=button(name+'  ·  '+(locked?'Qua '+K.stages[gate-1].name:tag),()=>start(id==='rush'?2:Math.min(1,gate),id));
  b.disabled=locked
 }
 button('Quay lại',maps);finishDialog()
}
function camp(page='bag'){
 const rank=World.level(data),points=a=>rank-1-a.reduce((x,y)=>x+y,0);
 const readOnly=!!data.checkpoint;
 dialog('camp','Cấp '+rank+' · '+data.xp+' EXP · '+data.gold+' bạc',page==='tree'?'Tu luyện':page==='quest'?'Nhật ký':'Hành trang',
 '<div class="modes" id="tabs"></div><p id="info"></p>');
 for(const [id,name] of Object.entries({bag:'Túi đồ',tree:'Kỹ năng',quest:'Thành tựu'})){
  const b=button(name,()=>camp(id));b.setAttribute('aria-pressed',page===id);$('tabs').append(b)
 }
 function action(name,fn,ok=true){
  const b=button(name,()=>{fn();persist();camp(page)});b.disabled=!ok||readOnly;return b
 }
 if(page==='bag'){
  text('info','Đang dùng '+(data.gear?'trọng kiếm':'kiếm nhẹ')+'. Phím 1–4 dùng vật phẩm. Chọn một dòng để mua thêm.');
  const rows=[];
  const filter=document.createElement('input');filter.type='search';filter.placeholder='Tìm vật phẩm';filter.setAttribute('aria-label','Tìm vật phẩm');
  $('details').append(filter);
  filter.oninput=()=>rows.forEach((b,i)=>b.hidden=!World.items[i].toLowerCase().includes(filter.value.trim().toLowerCase()));
  World.items.forEach((name,i)=>{
   const price=[12,10,8,16][i];
   const b=action((i+1)+' · '+name+' ×'+data.items[i]+'   /   '+price+' bạc',()=>{data.gold-=price;data.items[i]++},data.gold>=price&&data.items[i]<999);
   rows.push(b);b.title=['Hồi 35 máu','Hồi 50 chakra','Hồi 60 thể lực','Giảm nửa sát thương trong 6 giây'][i]
  });
  button('Xếp theo số lượng',()=>rows.slice().sort((a,b)=>data.items[rows.indexOf(b)]-data.items[rows.indexOf(a)]).reverse().forEach(b=>$('buttons').prepend(b)));
  action(data.owned?(data.gear?'Đổi về kiếm nhẹ':'Trang bị trọng kiếm'):'Rèn trọng kiếm · 75 bạc',()=>{
   if(!data.owned){data.gold-=75;data.owned=true}data.gear=1-data.gear
  },data.owned||data.gold>=75).title='Trọng kiếm tăng 32% đòn nặng, giảm 6% đòn nhẹ';
  const price=35+25*data.forge;
  action('Cường hóa +'+data.forge+'/5 · +4% công · '+price+' bạc',()=>{data.gold-=price;data.forge++},data.forge<5&&data.gold>=price);
  action('Chế bùa từ 2 trà và 1 suối lam',()=>{data.items[1]--;data.items[2]-=2;data.items[3]++},data.items[1]>0&&data.items[2]>=2&&data.items[3]<999)
 }else if(page==='tree'){
  text('info',points(data.talents)+' điểm kỹ năng · '+points(data.stats)+' điểm thuộc tính');
  for(const [key,labels] of Object.entries({talents:['Kiếm thuật +4,5% công','Hộ thể +4 HP và 4% kháng','Điều tức +1 chakra/s'],stats:['Sinh lực +5 HP','Sức mạnh +2,5%']})){
   labels.forEach((label,i)=>action(label+' · '+data[key][i],()=>data[key][i]++,points(data[key])>0&&data[key][i]<(key==='stats'?30:5)))
  }
  action('Đặt lại điểm · 25 bạc',()=>{if(confirm('Hoàn lại toàn bộ điểm?')){data.gold-=25;data.stats.fill(0);data.talents.fill(0)}},data.gold>=25&&rank>1)
 }else{
  text('info','Danh vọng '+(data.claimed.length*50)+' · '+['Lữ khách','Môn sinh','Kiếm sĩ','Nguyệt ảnh'][data.claimed.length]);
  for(const [id,goal,name] of World.quests){
   const done=data.claimed.includes(id);
   action(name+' · '+Math.min(goal,data[id])+'/'+goal+(done?' ✓':' · 40 bạc'),()=>{data.claimed.push(id);data.gold=Math.min(1e6,data.gold+40)},!done&&data[id]>=goal)
  }
 }
 if(readOnly)text('info','Đang có trận lưu. Kết thúc trận để thay đổi nhân vật.');
 button('Quay lại',s?pause:close);finishDialog()
}
function settings(){
 const prefs=data.prefs;
 dialog('prefs','Tùy chỉnh','Cài đặt','<div id="options"></div>');
 for(const [k,label,values,labels] of [
  ['quality','Đồ họa',[0,1,2,3],['Thấp','Vừa','Cao','Ultra']],['fps','Giới hạn FPS',[0,30,60,120,144],['Tự động']],
  ['scale','Cỡ chữ (%)',[85,100,115]],['reduced','Giảm hiệu ứng',[false,true],['Tắt','Bật']],
  ['shake','Rung camera',[false,true],['Tắt','Bật']],['aim','Hỗ trợ ngắm',[false,true],['Tắt','Bật']],
  ['master','Tổng'],['music','Nhạc'],['sfx','Hiệu ứng'],['ambient','Môi trường']
 ]){
  const row=document.createElement('label'),el=document.createElement(values?'select':'input');
  row.textContent=label;
  if(values)values.forEach((v,i)=>el.add(new Option(labels?.[i]??v,i,false,prefs[k]===v)));
  else{el.type='range';el.value=prefs[k]}
  el.onchange=()=>{prefs[k]=values?values[el.selectedIndex]:+el.value;apply();persist();size()};
  row.append(el);$('options').append(row)
 }
 button('Đổi phím',bindings);button('Cách chơi',help);button('Quay lại',s?pause:close);finishDialog()
}
function bindings(){
 dialog('keys','Chọn thao tác rồi nhấn phím mới','Điều khiển','<p>Esc để hủy. Phím đã dùng sẽ hoán đổi.</p>');
 for(const [k,v] of Object.entries(Input.labels)){
  const b=button(v+' · '+codes[k],()=>{capture=k;b.textContent='Nhấn phím mới…'})
 }
 button('Mặc định',()=>{data.prefs.bindings={};apply();persist();bindings()});
 button('Xong',settings);finishDialog()
}

$('go').onclick=continueGame;$('maps').onclick=()=>{audio();maps()};$('camp').onclick=()=>camp();$('pause').onclick=pause;
$('credits').onclick=credits;$('slots').onclick=selectSlot;$('settings').onclick=settings;
home();if(Cloud.recovery)account();requestAnimationFrame(tick);
})();
