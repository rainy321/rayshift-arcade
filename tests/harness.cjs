// Offline unit harness using only the local source tree and N-API Canvas.
// This exercises our app's event handlers with in-memory controls. It does not open a browser.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas}=require(process.env.CANVAS_PACKAGE||"@napi-rs/canvas");
const assert=require('node:assert/strict');
const folder=path.resolve(__dirname,'../project/web');
const text=n=>fs.readFileSync(path.join(folder,n),'utf8');
const ids=Array.from(text('index.html').matchAll(/\bid="([A-Za-z0-9]+)"/g),m=>m[1]);
const el=(type='div')=>({tagName:type.toUpperCase(),children:[],attributes:{},textContent:'',
 setAttribute(k,v){this.attributes[k]=String(v)},blur(){},append(d){this.children.push(d)},replaceChildren(){this.children=[]},
 showModal(){this.open=true},close(){this.open=false;this.onclose?.()}});
const controls=Object.fromEntries(ids.map(id=>[id,el()]));
controls.field=Object.assign(createCanvas(1152,612),el('canvas'));
const d={documentElement:{},hidden:false,getElementById:id=>controls[id],createElement:el,
 addEventListener(k,fn){this[k]=fn}};
const wnd={addEventListener(k,fn){this[k]=fn},devicePixelRatio:1};
const packets=new Map(),local={getItem:k=>packets.get(k)||null,setItem:(k,d)=>packets.set(k,d)};
let tick=0,loop;const media={matches:false};
const scope={document:d,window:wnd,localStorage:local,URLSearchParams,console,location:{hostname:'',search:'',protocol:'file:'},
 matchMedia:()=>media,requestAnimationFrame:fn=>(loop=fn),performance:{now:()=>tick}};
const context=vm.createContext(scope);
for(const k of ['course','engine','draw','app'])vm.runInContext(text(k+'.js'),context,{filename:k+'.js'});
const action=()=>controls.action.textContent;
function frame(ms){while(ms>0){const t=Math.min(50,ms);tick+=t;loop(tick);ms-=t}}
const tap=()=>controls.field.onpointerdown({button:0,isPrimary:true,preventDefault(){}});
const key=(code,repeat=false)=>wnd.keydown({code,repeat,target:{tagName:'BODY'},preventDefault(){}});
assert.equal(action(),'Start run');
controls.help.onclick();tap();assert.equal(action(),'Start run');controls.guideClose.onclick();
key('Space',true);assert.equal(action(),'Start run');key('Space');frame(850);
key('KeyP');assert.equal(action(),'Resume');frame(250);tap();assert.equal(action(),'Fire');
for (const [i,s] of scope.RAY_COURSE.levels.entries()){
 let best=Infinity,at;
 for(let j=0;j<2100;j++){const off=Math.abs(scope.Ray.aim(s,j)-s.y);if(off<best){best=off;at=j}}
 frame(at);if(i%2===0)tap();else key('Space');frame(360)
}
assert.equal(action(),'New run');
assert.equal(controls.best.textContent,'1650');assert.equal(packets.size,1);
assert.equal(JSON.parse([...packets.values()][0]).count,1);
controls.scores.onclick();assert.equal(controls.rows.children.length,1);assert.equal(controls.board.hidden,false);
controls.back.onclick();assert.equal(controls.board.hidden,true);
controls.lang.onclick();assert.equal(action(),'开始挑战');media.matches=true;wnd.resize();
assert.equal(controls.field.width,640);
frame(180);tap();frame(920);d.hidden=true;d.visibilitychange();assert.equal(action(),'继续');
d.hidden=false;d.visibilitychange();tap();frame(200);wnd.blur();assert.equal(action(),'继续');
frame(60300);assert.equal(action(),'开始挑战');assert.equal(controls.best.textContent,'1650');
console.log('In-memory control checks passed: help, keyboard, touch, pause, language, hiding, portrait, local scores, reset, perfect game.');
