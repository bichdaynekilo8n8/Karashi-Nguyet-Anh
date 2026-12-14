// Headless integration harness. No browser layout or real audio/network is simulated.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const elements={},listeners={},values=new Map()
const noop=()=>{}
const canvas=new Proxy({canvas:{style:{}},createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(obj,k)=>obj[k]||noop})
class Element{
 constructor(){this.children=[];this.dataset={};this.style={};this.classList={toggle:noop,remove:noop};this.parentElement=this}
 set innerHTML(v){for(const [,id] of v.matchAll(/id="([^"]+)"/g))elements[id]=new Element()}
 appendChild(b){this.children.push(b)}
 append(b){this.appendChild(b)}
 replaceChildren(){this.children=[]}
 querySelector(q){return q==='button'?this.children[0]:new Element()}
 showModal(){this.open=true}
 close(){this.open=false}
 addEventListener(k,fn){listeners[k]=fn}
 focus(){}
 setAttribute(){}
 add(){}
 getContext(){return canvas}
}
for(const [,id] of html.matchAll(/id="([^"]+)"/g))elements[id]=new Element()
const doc=Object.assign(new Element(),{documentElement:new Element(),getElementById:id=>elements[id],querySelectorAll:()=>[],createElement:()=>new Element()})
let time=0,raf;
const ctx={clearTimeout,setTimeout,document:doc,location:{hash:''},matchMedia:()=>({matches:false}),structuredClone,URLSearchParams,performance:{now:()=>time},navigator:{},innerWidth:1280,innerHeight:720,devicePixelRatio:1,Option:Element,confirm:()=>true,localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,String(v))},addEventListener:doc.addEventListener,setInterval:noop,requestAnimationFrame:fn=>raf=fn}
ctx.window=ctx;vm.createContext(ctx)
for(const [,file] of html.matchAll(/script src="([^"]+)"/g))vm.runInContext(fs.readFileSync('dist/'+file,'utf8'),ctx,{filename:file})
const frame=(n=1)=>{for(let i=0;i<n;i++)raf(time+=17)}
function press(code){listeners.keydown({code,preventDefault:noop})}
function click(label){
 const b=elements.buttons.children.find(b=>b.textContent.startsWith(label)&&!b.disabled);
 assert.ok(b,label);b.onclick()
}
const e=elements
frame();e.credits.onclick();click('Đóng');e.settings.onclick();click('Đổi phím');click('Trái');press('KeyB');click('Mặc định');click('Xong');click('Quay lại')
e.slots.onclick();click('Ô 2');e.go.onclick();press('KeyD');frame(24);press('KeyQ');frame(3);press('Escape')
assert.equal(e.heading.textContent,'Tạm dừng')
const snapshot=()=>JSON.parse(values.get('karashi.luna.2.2')).checkpoint
assert.ok(snapshot().p.x>500);assert.ok(snapshot().p.chakra<100)
click('Về menu');assert.equal(e.goText.textContent,'Tiếp tục trận đấu')
e.go.onclick();ctx.innerWidth=390;ctx.innerHeight=844;listeners.resize();frame(1);listeners.blur()
click('Hành trang');click('Quay lại');click('Tiếp tục');frame(4000)
assert.equal(e.heading.textContent,'Thử lại nhé!');assert.equal(snapshot(),null);click('Về menu')
e.maps.onclick();click('Thử thách');click('Luyện tập');press('KeyJ');frame(1800);assert.equal(e.heading.textContent,'Hoàn thành');click('Về menu')
e.maps.onclick();click('Thử thách');click('Khám phá');frame(5);press('Escape');click('Về menu')
console.log('UI flows passed (simulated DOM/Canvas)')
