'use strict';
(function (root) {
const W=root.World||require('./world').World;
const stages = [
  {name:'Rừng Trúc',tag:'Hạ các bóng đen trong rừng.',waves:['mm','mmm']},
  {name:'Phố Đèn Lồng',tag:'Vượt qua đội cung thủ canh phố.',waves:['mrm','rmrm']},
  {name:'Đỉnh Nguyệt',tag:'Đối đầu Quỷ Trăng, kẻ giữ cổng.',waves:['b']}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const defaults=()=>({open:0,level:0,best:[0,0,0],badges:[0,0,0],sound:true,mode:1,finished:false});
function load(store) {
  let d=defaults();
  try{
    const s=JSON.parse(store.getItem('karashi.luna.1')||'{}');
    const int=(v,m)=>Number.isInteger(v)?clamp(v,0,m):0;
    d.open=int(s.open,2); d.level=int(s.level,d.open);
    d.best=d.best.map((_,i)=>int(s.best?.[i],99999999));
    d.badges=d.badges.map((_,i)=>int(s.badges?.[i],3));
    d.mode=Number.isInteger(s.mode)?int(s.mode,2):1;
    d.sound=s.sound!==false;d.finished=!!s.finished && d.open===2;
  }catch{}
  return d;
}
function save(store,data){try{store.setItem('karashi.luna.1',JSON.stringify(data));return true}catch{return false}}
function make(level,mode=1,data=W.fresh(),trial=''){
  const task=W.trials[trial],rank=W.level(data);
  const maxHP=100+data.stats[0]*5+data.talents[1]*4;

  const s={trial,parries:0,seals:0,damage:0,limit:task?.[5]||(trial==='train'?30:0),
    stage:task?{name:task[0],tag:task[1],waves:task[3]}:stages[level],level,mode,elapsed:0,wave:0,next:0,status:'playing',score:0,combo:0,comboTime:0,bestCombo:0,kills:0,
    p:{x:450,y:0,vy:0,f:1,hp:maxHP,maxHP,rank,gear:data.gear,aim:data.prefs.aim,items:[...data.items],power:1+(rank-1)*.012+data.stats[1]*.025+data.talents[0]*.045+data.forge*.04,
    armor:data.talents[1]*.04,focus:data.talents[2],stamina:100,chakra:100,cool:[0,0,0,0],parry:0,guard:false,shield:0,counter:0,itemCD:0,buffer:0,queued:'',lock:0,energy:0,inv:0,atk:0,cd:0,dc:0,dash:0,ult:0,chain:0,chainT:0,run:0,move:0},
    mobs:[],shots:[],events:[],id:1};
  spawn(s);return s;
}
const timers=['inv','atk','cd','dash','dc','ult','chainT','parry','counter','shield','itemCD','buffer'];
const spellKeys=['spell0','spell1','spell2','spell3'],itemKeys=['item0','item1','item2','item3'];
const difficulty=[.66,1,1.35,1.64];
function spawn(s){
  let set=s.stage.waves[s.wave];
  for(let i=0;i<set.length;i++){
    const type=set[i], boss=type==='b', ranger=type==='r', max=(boss?820:type==='t'?170:type==='d'?1e6:ranger?62:80)*[.82,1,1.12,1.22][s.mode]*(s.trial==='plus'?1.45:1)*(boss&&s.wave?1.18:1);
    const coords={mm:[106,888],mmm:[78,853,950],mrm:[92,924,801],rmrm:[69,202,945,801],b:[806]};
    s.mobs.push({type,boss,ranger,id:s.id++,stun:0,burn:0,heal:2,evade:0,x:coords[set]?.[i]??(type==='d'?548:i%2?928-64*(i>>1):72+64*(i>>1)),y:0,f:1,hp:max,max,flash:0,t:0,wait:.85+i*.17,state:'walk',run:0,
      phase:1,cycle:0,aim:0,aimY:0,nextMove:'',knock:0,pace:(type==="a"?153:type==="t"?46:69)+(i%3)*11+(s.level===1?11:0)+(s.wave?10:0)});
  }
  s.events.push({type:'wave',wave:s.wave});
}
function shot(s,m,vx,vy){
  s.shots.push({x:m.x,y:m.boss?-63:-42,vx,vy,r:m.boss?10:7,damage:m.boss?13:10,boss:m.boss});
}
function hitPlayer(s,base,dir,source){
  const p=s.p;
  if(p.hp<=0)return;
  const front=p.f===-dir||!dir;
  if(p.inv>0){
    if(p.dash>.08&&!p.perfect){
      p.perfect=true;p.counter=1;p.energy=Math.min(100,p.energy+15);
      s.events.push({type:'perfect',x:p.x,y:p.y-38})
    }
    return;
  }
  if(p.guard&&front&&p.parry>0){
    s.parries++;p.counter=1.15;p.inv=.4;p.stamina=Math.min(100,p.stamina+15);
    if(source){source.stun=.72;source.state='recover';source.t=.2}
    s.events.push({type:'parry',x:p.x,y:p.y-38});return
  }
  const block=front&&p.guard&&p.stamina>=12;
  if(block)p.stamina-=12;
  const damage=Math.ceil(base*difficulty[s.mode]*(1-p.armor)*(block?.22:1)*(p.shield?.5:1));
  p.hp=Math.max(0,p.hp-damage);p.inv=.78;p.x=clamp(p.x+dir*(block?5:24),32,968);s.combo=0;
  p.energy=Math.min(100,p.energy+10);
  s.events.push({type:'hurt',x:p.x,y:p.y-60,amount:damage});
}
function hurt(s,m,base,burst=false){
  if(m.hp<=0)return;
  const p=s.p,critical=!burst&&s.combo%7===6;
  const amount=Math.round(base*p.power*(critical?1.5:1)*(m.type==='t'&&!burst&&!m.stun?.66:1));
  s.damage+=Math.min(amount,m.hp);m.hp=Math.max(0,m.hp-amount);m.flash=.11;
  if(!m.boss&&!['d','t'].includes(m.type)){
    m.knock=Math.sign(m.x-p.x)*(burst?200:114);
    if(m.state==='warn'&&!m.ranger){m.state='walk';m.wait=.18}
  }
  s.combo++;s.comboTime=1.65;s.bestCombo=Math.max(s.bestCombo,s.combo);
  if(!burst)p.energy=Math.min(100,p.energy+11);
  s.score+=Math.round((10+Math.min(20,s.combo)*2)*[.8,1,1.3,1.55][s.mode]);
  s.events.push({type:'hit',critical,x:m.x,y:m.boss?-72:-37,amount});
  if(!m.hp){s.kills++;s.score+=m.boss?1000:m.ranger?180:125;s.events.push({type:'ko',x:m.x,y:-32})}
}
function move(p,dir,press,dt){
  if(press.jump&&p.y>=0&&!p.wind&&!p.dash)p.vy=-525;
  if(!p.dash&&!p.wind&&dir&&!p.guard)p.f=dir;
  if(press.dash&&!p.dc&&!p.wind&&!p.ult&&p.stamina>=25){
    p.dc=1.24;p.dash=.18;p.inv=Math.max(p.inv,.28);p.stamina-=25;p.perfect=false;p.guard=false
  }
  p.move=dir;p.run+=dt*(dir?p.sprint?18:13:3);
  p.x=clamp(p.x+(p.dash?p.f*1050:dir*(p.guard?85:p.sprint?385:p.wind?150:272))*dt,32,968);
  p.vy+=1220*dt;p.y+=p.vy*dt;if(p.y>=0){p.y=0;p.vy=0}
}
function strike(s){
  const p=s.p;
  const range=p.heavy?162:p.chain===3?139:119;
  const damage=(p.heavy?54:p.chain===3?36:25)*(p.counter?1.8:1)*(p.gear?(p.heavy?1.32:.94):1);
  p.atk=.21;p.counter=0;
  for(const m of s.mobs){
    const d=(m.x-p.x)*p.f;
    if(d>=-29&&d<=range+(m.boss?20:0)&&p.y>-(m.boss?140:77)){
      if(p.heavy&&!m.boss)m.stun=.4;
      hurt(s,m,damage)
    }
  }
  s.events.push({type:'slash',x:p.x,y:p.y-28});
}
function act(s,inputs,press,dt){
  const p=s.p;
  for(const k of timers)if(p[k]>0)p[k]=Math.max(0,p[k]-dt);
  if(p.wind){p.wind=Math.max(0,p.wind-dt);if(!p.wind)strike(s)}
  const dir=Number(!!inputs.right)-Number(!!inputs.left);
  if(press.lock)p.lock=s.mobs[s.mobs.findIndex(m=>m.id===p.lock)+1]?.id||0;
  let near;
  for(const m of s.mobs){
    if(m.id===p.lock){near=m;break}
    if(p.aim&&(!near||Math.abs(m.x-p.x)<Math.abs(near.x-p.x)))near=m
  }
  if(press.guard&&!p.cd&&!p.dc&&p.stamina>=8){p.parry=.18;p.stamina-=8;p.dc=.32}
  p.guard=!!(inputs.guard||p.parry)&&!p.cd&&!p.dash&&!p.ult&&p.stamina>0;
  if(p.guard&&near)p.f=Math.sign(near.x-p.x)||p.f;
  p.sprint=!!(inputs.sprint&&dir&&!p.guard&&p.stamina>1);
  p.stamina=clamp(p.stamina+dt*(p.sprint?-19:p.guard?-4:22),0,100);
  p.chakra=Math.min(100,p.chakra+dt*(5+p.focus));
  const dash=p.dash,jump=p.y===0;
  move(p,dir,press,dt);
  if(!dash&&p.dash)s.events.push({type:'dash',x:p.x,y:p.y});
  if(jump&&p.y<0)s.events.push({type:'jump',x:p.x,y:p.y});
  for(let i=0;i<4;i++){
    p.cool[i]=Math.max(0,p.cool[i]-dt);
    if(press[itemKeys[i]]&&p.items[i]&&!p.itemCD){
      const stat=['hp','chakra','stamina','shield'][i],cap=[p.maxHP,100,100,6][i];
      if(p[stat]<cap){p[stat]=Math.min(cap,p[stat]+[35,50,60,6][i]);p.items[i]--;p.itemCD=3}
    }
  }
  if(press.attack||press.heavy){p.buffer=.19;p.queued=press.heavy?'heavy':'attack'}
  if(p.cd||p.dash||p.ult||p.guard)return;
  if(press.burst&&p.energy>=100){
    p.energy=0;p.ult=.57;p.inv=Math.max(p.inv,.68);s.shots.length=0;
    for(const m of s.mobs)hurt(s,m,112,true);
    s.events.push({type:'burst',x:p.x,y:p.y-36});return
  }
  for(let i=0;i<4;i++){
    if(!press[spellKeys[i]]||p.cool[i])continue;
    const [,cost,cd,range,dmg,color]=W.spells[i];
    if(p.chakra<cost||i===2&&p.hp===p.maxHP)continue;
    p.chakra-=cost;p.cool[i]=cd;p.cd=.27;
    if(i===2)p.hp=Math.min(p.maxHP,p.hp+28);
    if(near)p.f=Math.sign(near.x-p.x)||p.f;
    for(const m of s.mobs){
      if(i===2||Math.abs(m.x-p.x)>range||i===0&&(m.x-p.x)*p.f<0)continue;
      if(i===1)m.burn=1.2;
      if(i===3){m.stun=m.boss?.36:1;m.state='recover';m.t=.18}
      hurt(s,m,dmg,true)
    }
    s.events.push({type:'cast',color,x:p.x,y:p.y-36,range,i,dir:p.f});return
  }
  if(inputs.attack||p.buffer){
    p.heavy=!!p.buffer&&p.queued==='heavy';
    if(p.heavy&&p.stamina<20)return;
    if(p.heavy)p.stamina-=20;
    p.buffer=0;p.chain=p.chainT?p.chain%3+1:1;p.wind=p.heavy?.2:.05;
    p.cd=p.heavy?.56:p.chain===3?.38:.27;p.chainT=.8;
    if(near&&(Math.abs(near.x-p.x)<180||p.lock))p.f=Math.sign(near.x-p.x)||p.f;
  }
}
function stepEnemy(s,m,dt){
  const p=s.p;
  m.flash=Math.max(0,m.flash-dt);m.wait=Math.max(0,m.wait-dt);m.t=Math.max(0,m.t-dt);
  m.x=clamp(m.x+m.knock*dt,30,970);m.knock*=Math.exp(-dt*11);
  if(m.type==='d')return;
  if(m.stun>0){m.stun-=dt;return}
  if(m.burn>0){m.burn-=dt;if(m.burn<=0){hurt(s,m,16,true);if(!m.hp)return}}
  let dx=p.x-m.x,dir=Math.sign(dx)||m.f,dist=Math.abs(dx);
  if(m.boss&&m.phase===1&&m.hp<=m.max*.5){
    m.phase=2;m.state='recover';m.t=.55;m.cycle=0;
    s.events.push({type:'phase'});return;
  }
  if(m.state==='recover'){if(m.t===0){m.state='walk';m.wait=m.boss?.22:.34;}return;}
  if(m.state==='charge'){
    m.x=clamp(m.x+m.f*760*dt,42,958);
    if(Math.abs(m.x-p.x)<68&&p.y>-74)hitPlayer(s,19,m.f,m);
    if(!m.t||m.x===42||m.x===958){m.state='recover';m.t=1.05;}
    return;
  }
  if(m.state==='warn'){
    if(m.t>0)return;
    const a=m.nextMove;
    s.events.push({type:a,x:m.x,y:-36});
    m.state='recover';m.t=m.boss?1.13:m.ranger?1.03:.73;
    if(a==='cut'&&dist<83&&p.y>-63&&dx*m.f>=-19)hitPlayer(s,m.type==='t'?21:12,m.f,m);
    if(a==='arrow'){
      const dy=m.aimY-(-42), l=Math.hypot(m.aim-m.x,dy)||1;
      shot(s,m,(m.aim-m.x)/l*300,dy/l*300);
    }
    if(a==='rush'){m.state='charge';m.t=.52;}
    if(a==='ring'&&Math.abs(p.x-m.aim)<126&&p.y>-84)hitPlayer(s,21,dir,m);
    if(a==='fan'){
      for(let side of [-1,1])for(let a of [-.48,-.08,.23])shot(s,m,side*Math.cos(a)*275,Math.sin(a)*275);
    }
    return;
  }
  if(m.type==='h'&&(m.heal-=dt)<=0){
    const ally=s.mobs.find(o=>o!==m&&o.hp>0&&o.hp<o.max);
    if(ally){ally.hp=Math.min(ally.max,ally.hp+18);s.events.push({type:'heal',x:ally.x,y:-53})}
    m.heal=4;
  }
  m.f=dir;
  if((m.ranger||m.type==='h')&&dist<230&&m.x>60&&m.x<940&&m.wait>.1){m.x-=dir*dt*96;m.run+=dt*10;return}
  if(m.type==='a'&&p.wind>0&&dist<122&&s.elapsed>m.evade){
    m.x=clamp(m.x-dir*60,30,970);m.evade=s.elapsed+3;return
  }
  if(!m.wait&&(m.boss||m.ranger||dist<64)){
    m.state='warn';m.aim=p.x;m.aimY=p.y-35;
    m.nextMove=m.boss?(m.phase===1?['rush','ring'][m.cycle++%2]:['fan','rush','ring'][m.cycle++%3]):m.ranger?'arrow':'cut';
    m.t=m.warnTime=({rush:.9,ring:1,fan:.86,arrow:.72,cut:.49})[m.nextMove]*(s.mode===3?.74:s.mode===0?1.2:1);return;
  }
  if(!m.boss&&dist>(m.ranger?380:54)){m.x+=dir*m.pace*dt*(s.mode===3?1.35:s.mode===2?1.18:1);m.run+=dt*11;}
}
function step(s,inputs={},press={},dt=1/60){
  if(s.status!=='playing')return;
  s.elapsed+=dt;s.comboTime=Math.max(0,s.comboTime-dt);if(!s.comboTime)s.combo=0;
  act(s,inputs,press,dt);
  if(s.trial==='explore'){
    const target=[115,880,336,700][s.seals];
    if(Math.abs(s.p.x-target)<33){
      if(s.seals===3){s.status='won';s.events.push({type:'win'})}
      else {s.seals++;s.score+=100;s.events.push({type:'seal'})}
    }
    return
  }
  if(s.limit&&s.elapsed>=s.limit&&s.mobs.some(m=>m.hp>0)){
    const win=s.trial==='train'&&s.damage>=350;
    s.status=win?'won':'lost';s.events.push({type:win?'win':'lose'});return
  }
  let live=0;
  for(const m of s.mobs)if(m.hp>0)s.mobs[live++]=m;
  s.mobs.length=live;
  if(s.mobs.length===0){
    s.shots.length=0;
    if(s.wave+1>=s.stage.waves.length){
      s.score+=s.p.hp*3;s.status='won';s.events.push({type:'win'});return;
    }
    if(!s.next)s.next=1.35;
    s.next-=dt;
    if(s.next<=0){s.next=0;s.wave++;spawn(s);}return;
  }
  for(let i=0;i<s.mobs.length;i++){
    const m=s.mobs[i];stepEnemy(s,m,dt);
    for(let j=0;j<i;j++){
      const o=s.mobs[j],gap=m.x-o.x;
      if(Math.abs(gap)>=40||m.state!=='walk'||o.state!=='walk')continue;
      const push=(Math.sign(gap)||1)*(40-Math.abs(gap))/2;
      m.x=clamp(m.x+push,30,970);o.x=clamp(o.x-push,30,970)
    }
  }
  for(let b of s.shots){
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(Math.abs(b.x-s.p.x)<b.r+20&&b.y>s.p.y-67-b.r&&b.y<s.p.y+b.r){
      hitPlayer(s,b.damage,Math.sign(b.vx)); b.dead=true;
    }
  }
  let visible=0;
  for(const b of s.shots)if(!b.dead&&b.x>-20&&b.x<1020&&b.y>-460&&b.y<8)s.shots[visible++]=b;
  s.shots.length=visible;
  if(s.p.hp<=0){s.status='lost';s.events.push({type:'lose'});}
}
function finish(s,d){
  if(s.trial||s.status!=='won'||s.recorded)return;
  s.recorded=true; d.best[s.level]=Math.max(d.best[s.level],s.score);
  d.badges[s.level]=Math.max(d.badges[s.level],1+(s.p.hp>=40)+(s.p.hp>=75));
  d.open=Math.max(d.open,Math.min(2,s.level+1));d.level=d.open;
  if(s.level===2)d.finished=true;
}
root.Karashi={stages,make,load,save,step,finish,clamp};
})(typeof module!=='undefined'?module.exports:window);
