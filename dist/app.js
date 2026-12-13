'use strict';
(()=>{
const $=id=>document.getElementById(id);
const K=window.Karashi;
const hidden=(id,v)=>{$(id).hidden=v};
const text=(id,v)=>{let e=$(id);if(e.textContent!==String(v))e.textContent=v};
const number=n=>n.toLocaleString('vi-VN');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let storage;try{storage=localStorage;}catch{}
const data=K.load(storage);
let s=null,paused=false,dialogKind='',soundEngine,shake=0,fx=[],toastTime=0,anim=0;
let pressed={},held={},pointers=new Map(),keyboard=new Set();
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'jump',ArrowUp:'jump',Space:'jump',KeyJ:'attack',KeyK:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyL:'burst'};
const panel=$('panel'),modes=['Dễ','Thường','Khó'];
const actions=[...document.querySelectorAll('[data-input]')];
const playing=()=>!!s&&s.status==='playing'&&!paused&&!panel.open;
function persist(){if(!K.save(storage,data))text('saveText','Chỉ lưu trong lần chơi này');}
function audio(){
  if(!data.sound)return;
  try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!soundEngine)soundEngine=new AC();if(soundEngine.state==='suspended')soundEngine.resume().catch(()=>{});}catch{}
}
function note(hz,end,duration=.13,vol=.053,style='sine',delay=0){
  if(!data.sound||!soundEngine)return;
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
function resetKeys(){held={};pressed={};pointers.clear();keyboard.clear();actions.forEach(b=>b.classList.remove('pressed'));}
function collect(){
  const previous=held;held={};
  for(const code of keyboard)held[keys[code]]=true;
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
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(panel.open)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    if(playing()&&!e.repeat){e.preventDefault();pause();}return;
  }
  if(!s&&(e.code==='Enter'||e.code==='Space')&&document.activeElement===document.body){e.preventDefault();start(data.level);return;}
  if(!(e.code in keys)||!playing())return;
  e.preventDefault();if(e.repeat)return;
  if(e.code==='KeyL'&&s.p.energy<100)toast('Đánh trúng để tích đầy nội lực.',1.2);
  keyboard.add(e.code);collect();
});
window.addEventListener('keyup',e=>{keyboard.delete(e.code);collect()});
function size(){Art.layout(s?s.level:-1);Art.draw(s,anim,fx,0);Art.wind(anim)}
window.addEventListener('resize',size);
function close(){if(panel.open)panel.close();dialogKind='';resetKeys();}
function button(label,fn,primary=false){
  let b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.onclick=()=>{audio();fn()};$('buttons').appendChild(b);return b;
}
function dialog(kind,kicker,title,html){
  dialogKind=kind;resetKeys();text('eyebrow',kicker);text('heading',title);$('details').innerHTML=html;$('buttons').replaceChildren();if(!panel.open)panel.showModal();
}
function finishDialog(){let b=$('buttons').querySelector('button');if(b)b.focus({preventScroll:true});panel.scrollTop=0;}
function home(){
  close();paused=false;s=null;fx=[];shake=0;toastTime=0;
  for(const id of ['pause','hud','touch','keyHints','toast'])hidden(id,true);
  for(const id of ['home','crest'])hidden(id,false);
  text('goText',data.finished?'Chơi lại hành trình':data.level?'Tiếp tục':'Bắt đầu');
  text('high',number(data.best.reduce((a,b)=>a+b,0)));soundIcon();size();persist();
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
  button('Quay lại',close);finishDialog();
}
function help(){
  const during=!!s;
  dialog('help','Bí kíp của Karashi','Cách chơi',
    '<p>Diệt hai đợt bóng đen ở mỗi khu rồi hạ Quỷ Trăng trên đỉnh núi.</p>'+
    '<ul><li><strong>A / D</strong> hoặc <strong>← / →</strong> để di chuyển. <strong>W</strong> hoặc <strong>Space</strong> để nhảy.</li>'+
    '<li>Giữ <strong>J</strong> để đánh liên hoàn ở cự ly gần. Karashi sẽ quay về phía kẻ địch gần nhất.</li>'+
    '<li>Nhấn <strong>K</strong> để lướt xuyên đòn. Né trước khi vùng đỏ hoặc vòng tím phát nổ.</li>'+
    '<li>Đủ 100% nội lực, bấm <strong>L</strong> để tung Nguyệt Trảm, đánh toàn sân và xóa đạn.</li>'+
    '<li><strong>Esc</strong> để tạm dừng. Trên điện thoại, dùng các nút cảm ứng và xoay ngang để nhìn rõ hơn.</li></ul>'+
    '<p>Hoàn thành màn sẽ hồi đầy máu và mở màn tiếp theo. Giữ được 40 hoặc 75 máu để nhận thêm sao.</p>');
  button('Đã hiểu',during?pause:close,true);finishDialog();
}
function pause(){
  if(!s||s.status!=='playing')return;paused=true;resetKeys();
  dialog('pause',s.stage.name+' · '+modes[s.mode],'Tạm dừng','<p>'+number(s.score)+' điểm · '+s.p.hp+' máu</p>');
  button('Tiếp tục',resume,true);button('Cách chơi',help);button('Chơi lại màn',()=>start(s.level));button('Về menu',home);finishDialog();
}
function resume(){close();paused=false;last=performance.now();acc=0;audio()}
function interrupt(){resetKeys();if(playing())pause();}
window.addEventListener('blur',interrupt);document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
panel.addEventListener('cancel',e=>{e.preventDefault();if(dialogKind==='pause')resume();else if(dialogKind==='help'&&s)pause();else if(s)home();else close()});
function toast(msg,life=2.8){text('toast',msg);hidden('toast',false);toastTime=life;}
function start(i){
  if(i<0||i>data.open)return;
  close();audio();chime();paused=false;fx=[];shake=0;
  s=K.make(i,data.mode);hidden('home',true);hidden('crest',true);
  for(const id of ['pause','hud','touch','keyHints'])hidden(id,false);
  hidden('boss',i!==2);hidden('combo',true);hidden('toast',true);
  last=performance.now();acc=0;size();hud();handle();
}
function outcome(){
  let won=s.status==='won',lastStage=s.level===2;
  const stats=number(s.score)+' điểm · Liên kích cao nhất ×'+s.bestCombo;
  if(won){
    K.finish(s,data);persist();
    let stars=1+(s.p.hp>=40)+(s.p.hp>=75);
    dialog('won',s.stage.name+' · '+modes[s.mode],lastStage?'Trăng lại sáng':'Vượt màn!',
      '<div class="stars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div><p>'+stats+'</p><p>'+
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
function hud(){
  const p=s.p;
  text('hp',p.hp+' / 100');$('health').style.width=p.hp+'%';$('charge').style.width=p.energy+'%';
  $('charge').parentElement.classList.toggle('ready',p.energy>=100);
  $('nova').classList.toggle('ready',p.energy>=100);$('rush').classList.toggle('cooling',p.dc>0);
  text('energy',p.energy===100?'Tuyệt kỹ sẵn sàng':'Nội lực: '+p.energy+'%');
  text('cool',p.dc?'Lướt: '+p.dc.toFixed(1)+' s':'Lướt: OK');
  text('area',s.stage.name);text('wave',s.level===2?'Trận quyết đấu':'Đợt '+(s.wave+1)+' / '+s.stage.waves.length);text('score',number(s.score));
  if(s.level===2){
    let boss=s.mobs[0];text('phase','Pha '+(boss?boss.phase:2));$('bossbar').style.width=(boss?100*boss.hp/boss.max:0)+'%';
  }
  hidden('combo',s.combo<3);text('combo',s.combo+' liên kích');
}
function handle(){
  for(const e of s.events){
    if(e.type==='wave'){
      toast(s.wave?'Đợt '+(s.wave+1)+' · '+s.stage.name:s.level===0?'Áp sát và giữ Đánh (J) · Lướt (K) để né':s.level===1?'Lướt qua đường ngắm của cung thủ':'Né vạch đỏ và vòng tím rồi phản công',s.wave?1.25:3.6);
    }
    if(e.type==='hit'||e.type==='hurt'||e.type==='ko'||e.type==='burst'||e.type==='ring'||e.type==='dash'){
      const hurt=e.type==='hurt',burst=e.type==='burst',col=hurt?'#ff8161':burst?'#c1faff':e.type==='ring'?'#eab1ff':'#ffdd96';
      if(!reduced)shake=Math.max(shake,burst?9:hurt?6:2);
      for(let i=0;i<(reduced?2:burst?65:e.type==='ko'?20:8);i++){
        const life=.16+Math.random()*.43;
        fx.push({x:e.x,y:e.y,dx:(Math.random()-.5)*(burst?900:288),dy:(Math.random()-.7)*288,col,life,max:life,r:Math.random()*3+1});
      }
      if(e.amount)fx.push({x:e.x,y:e.y-38,dx:0,dy:-92,col,life:.56,max:.56,label:(hurt?'−':'')+e.amount});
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
let last=performance.now(),acc=0;
function tick(time){
  const dt=Math.min(.1,Math.max(0,(time-last)/1000));last=time;
  if(!paused&&(!s||s.status==='playing'))anim+=dt;
  if(playing()){
    acc+=dt;
    while(acc>=1/60&&playing()){
      K.step(s,held,pressed,1/60);pressed={};handle();acc-=1/60;
    }
    if(toastTime>0){toastTime-=dt;if(toastTime<=0)hidden('toast',true);}
    for(const f of fx){f.life-=dt;f.x+=f.dx*dt;f.y+=f.dy*dt;if(!f.label)f.dy+=400*dt;}
    fx=fx.filter(f=>f.life>0);shake=Math.max(0,shake-dt*38);
    hud();Art.draw(s,anim,fx,shake);
  }
  if(!reduced&&!paused)Art.wind(anim);
  requestAnimationFrame(tick);
}
$('go').onclick=()=>start(data.finished?0:data.level);$('maps').onclick=()=>{audio();maps()};$('help').onclick=help;$('pause').onclick=pause;
home();requestAnimationFrame(tick);
})();
