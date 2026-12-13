'use strict';
(function (root) {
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
function make(level,mode=1){
  const s={stage:stages[level],level,mode,elapsed:0,wave:0,next:0,status:'playing',score:0,combo:0,comboTime:0,bestCombo:0,kills:0,
    p:{x:450,y:0,vy:0,f:1,hp:100,energy:0,inv:0,atk:0,cd:0,dc:0,dash:0,ult:0,chain:0,chainT:0,run:0,move:0},
    mobs:[],shots:[],events:[],id:1};
  spawn(s);return s;
}
const difficulty=[.66,1,1.35];
function spawn(s){
  let set=s.stage.waves[s.wave];
  for(let i=0;i<set.length;i++){
    const type=set[i], boss=type==='b', ranger=type==='r', max=(boss?820:ranger?62:80)*(s.mode===2?1.12:s.mode===0?.82:1);
    const coords={mm:[106,888],mmm:[78,853,950],mrm:[92,924,801],rmrm:[69,202,945,801],b:[806]};
    s.mobs.push({type,boss,ranger,id:s.id++,x:coords[set][i],y:0,f:1,hp:max,max,flash:0,t:0,wait:.85+i*.17,state:'walk',run:0,
      phase:1,cycle:0,aim:0,aimY:0,nextMove:'',knock:0,pace:69+(i%3)*11+(s.level===1?11:0)+(s.wave?10:0)});
  }
  s.events.push({type:'wave',wave:s.wave});
}
function shot(s,m,vx,vy){
  s.shots.push({x:m.x,y:m.boss?-63:-42,vx,vy,r:m.boss?10:7,damage:m.boss?13:10,boss:m.boss});
}
function hitPlayer(s,base,dir){
  const p=s.p;
  if(p.inv>0||p.hp<=0)return;
  const damage=Math.ceil(base*difficulty[s.mode]);
  p.hp=Math.max(0,p.hp-damage); p.inv=.78;p.x=clamp(p.x+dir*24,32,968);s.combo=0;
  p.energy=Math.min(100,p.energy+10);
  s.events.push({type:'hurt',x:p.x,y:p.y-60,amount:damage});
}
function hurt(s,m,amount,burst=false){
  if(m.hp<=0)return;
  const p=s.p;m.hp=Math.max(0,m.hp-amount);m.flash=.11;
  if(!m.boss){m.knock=Math.sign(m.x-p.x)*(burst?200:114);if(m.state==='warn' && !m.ranger){m.state='walk';m.wait=.18;}}
  s.combo++;s.comboTime=1.65;s.bestCombo=Math.max(s.bestCombo,s.combo);
  if(!burst)p.energy=Math.min(100,p.energy+11);
  s.score+=Math.round((10+Math.min(20,s.combo)*2)*[.8,1,1.3][s.mode]);
  s.events.push({type:'hit',x:m.x,y:m.boss?-72:-37,amount});
  if(m.hp<=0){s.kills++;s.score+=m.boss?1000:m.ranger?180:125;s.events.push({type:'ko',x:m.x,y:-32});}
}
function act(s,inputs,press,dt){
  const p=s.p;
  for(const k of ['inv','atk','cd','dash','dc','ult','chainT'])p[k]=Math.max(0,p[k]-dt);
  const dir=Number(!!inputs.right)-Number(!!inputs.left);
  let grounded=p.y>=0;
  if(press.jump&&grounded){p.vy=-525;s.events.push({type:'jump',x:p.x,y:0});}
  if(!p.dash&&dir)p.f=dir;
  if(press.dash&&!p.dc){
    p.dc=1.24;p.dash=.18;p.inv=Math.max(p.inv,.28);s.events.push({type:'dash',x:p.x,y:p.y});
  }
  p.move=dir;p.run+=dt*(dir?13:3);
  p.x=clamp(p.x+(p.dash?p.f*1050:dir*272)*dt,32,968);
  p.vy+=1220*dt;p.y+=p.vy*dt;if(p.y>=0){p.y=0;p.vy=0;}
  if(press.burst&&p.energy>=100){
    p.energy=0;p.ult=.57;p.inv=Math.max(p.inv,.68);s.shots.length=0;
    for(const m of s.mobs)hurt(s,m,112,true);
    s.events.push({type:'burst',x:p.x,y:p.y-36});
  }
  if((inputs.attack||press.attack)&&!p.cd&&!p.dash&&!p.ult){
    p.chain=p.chainT?(p.chain%3)+1:1;p.atk=.21;p.cd=p.chain===3?.38:.27;p.chainT=.8;
    const near=s.mobs.filter(m=>m.hp>0).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
    if(near&&Math.abs(near.x-p.x)<150)p.f=Math.sign(near.x-p.x)||p.f;
    const range=p.chain===3?139:119;
    for(const m of s.mobs){
      const d=(m.x-p.x)*p.f;
      if(d>=-29&&d<=range+(m.boss?20:0)&&p.y>-(m.boss?140:77))hurt(s,m,p.chain===3?36:25);
    }
    s.events.push({type:'slash',x:p.x,y:p.y-28});
  }
}
function stepEnemy(s,m,dt){
  const p=s.p;
  m.flash=Math.max(0,m.flash-dt);m.wait=Math.max(0,m.wait-dt);m.t=Math.max(0,m.t-dt);
  m.x=clamp(m.x+m.knock*dt,30,970);m.knock*=Math.exp(-dt*11);
  let dx=p.x-m.x,dir=Math.sign(dx)||m.f,dist=Math.abs(dx);
  if(m.boss&&m.phase===1&&m.hp<=m.max*.5){
    m.phase=2;m.state='recover';m.t=.55;m.cycle=0;
    s.events.push({type:'phase'});return;
  }
  if(m.state==='recover'){if(m.t===0){m.state='walk';m.wait=m.boss?.22:.34;}return;}
  if(m.state==='charge'){
    m.x=clamp(m.x+m.f*760*dt,42,958);
    if(Math.abs(m.x-p.x)<68&&p.y>-74)hitPlayer(s,19,m.f);
    if(!m.t||m.x===42||m.x===958){m.state='recover';m.t=1.05;}
    return;
  }
  if(m.state==='warn'){
    if(m.t>0)return;
    const a=m.nextMove;
    s.events.push({type:a,x:m.x,y:-36});
    m.state='recover';m.t=m.boss?1.13:m.ranger?1.03:.73;
    if(a==='cut'&&dist<83&&p.y>-63&&dx*m.f>=-19)hitPlayer(s,12,m.f);
    if(a==='arrow'){
      const dy=m.aimY-(-42), l=Math.hypot(m.aim-m.x,dy)||1;
      shot(s,m,(m.aim-m.x)/l*300,dy/l*300);
    }
    if(a==='rush'){m.state='charge';m.t=.52;}
    if(a==='ring'&&Math.abs(p.x-m.aim)<126&&p.y>-84)hitPlayer(s,21,dir);
    if(a==='fan'){
      for(let side of [-1,1])for(let a of [-.48,-.08,.23])shot(s,m,side*Math.cos(a)*275,Math.sin(a)*275);
    }
    return;
  }
  m.f=dir;
  if(!m.wait&&(m.boss||m.ranger||dist<64)){
    m.state='warn';m.aim=p.x;m.aimY=p.y-35;
    m.nextMove=m.boss?(m.phase===1?['rush','ring'][m.cycle++%2]:['fan','rush','ring'][m.cycle++%3]):m.ranger?'arrow':'cut';
    m.t=m.warnTime=({rush:.9,ring:1,fan:.86,arrow:.72,cut:.49})[m.nextMove];return;
  }
  if(!m.boss&&dist>(m.ranger?380:54)){m.x+=dir*m.pace*dt*(s.mode===2?1.18:1);m.run+=dt*11;}
}
function step(s,inputs={},press={},dt=1/60){
  if(s.status!=='playing')return;
  s.elapsed+=dt;s.comboTime=Math.max(0,s.comboTime-dt);if(!s.comboTime)s.combo=0;
  act(s,inputs,press,dt);
  s.mobs=s.mobs.filter(m=>m.hp>0);
  if(s.mobs.length===0){
    s.shots.length=0;
    if(s.wave+1>=s.stage.waves.length){
      s.score+=s.p.hp*3;s.status='won';s.events.push({type:'win'});return;
    }
    if(!s.next)s.next=1.35;
    s.next-=dt;
    if(s.next<=0){s.next=0;s.wave++;spawn(s);}return;
  }
  for(let m of s.mobs)stepEnemy(s,m,dt);
  for(let b of s.shots){
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(Math.abs(b.x-s.p.x)<b.r+20&&b.y>s.p.y-67-b.r&&b.y<s.p.y+b.r){
      hitPlayer(s,b.damage,Math.sign(b.vx)); b.dead=true;
    }
  }
  s.shots=s.shots.filter(b=>!b.dead&&b.x>-20&&b.x<1020&&b.y>-460&&b.y<8);
  if(s.p.hp<=0){s.status='lost';s.events.push({type:'lose'});}
}
function finish(s,d){
  if(s.status!=='won'||s.recorded)return;
  s.recorded=true; d.best[s.level]=Math.max(d.best[s.level],s.score);
  d.badges[s.level]=Math.max(d.badges[s.level],1+(s.p.hp>=40)+(s.p.hp>=75));
  d.open=Math.max(d.open,Math.min(2,s.level+1));d.level=d.open;
  if(s.level===2)d.finished=true;
}
root.Karashi={stages,make,load,save,step,finish,clamp};
})(typeof module!=='undefined'?module.exports:window);
