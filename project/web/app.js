(function(){
'use strict';
const $=id=>document.getElementById(id), ctx=$('field').getContext('2d',{alpha:false});
const remote=location.hostname==='127.0.0.1'&&location.protocol==='http:';
const separate=new URLSearchParams(location.search).get('board')==='1';
const compact=matchMedia('(max-width:690px) and (orientation:portrait)');
const day=()=>{const now=new Date();return [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-')};
let lang='en',time=performance.now(),board=separate,session={day:day(),count:0,top:[]};
let status=remote?'server':'device',w=0,h=0,lastRefresh=0,pending=false;
const tr=(a,b)=>lang==='zh'?b:a;
const write=(id,v)=>{$(id).textContent=v};
const stKey='rayshift-FS01-v1',runId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
function safeScore(x){
 return x && typeof x.day==='string' && Number.isInteger(x.count) && x.count>=0 &&
    Array.isArray(x.top)&&x.top.length<=10&&x.top.every(t=>['n','hits','centers','score','streak'].every(k=>Number.isInteger(t[k])&&t[k]>=0));
}
function local(){
 try{
  const x=JSON.parse(localStorage.getItem(stKey));
  if(safeScore(x)&&x.day===day())return x;
 }catch{status='memory'}
 return session.day===day()?session:{day:day(),count:0,top:[]};
}
function remember(data){
 session=data;try{localStorage.setItem(stKey,JSON.stringify(data))}catch{status='memory'}
}
let scores=local();
function redrawRank(){
 write('best',String(scores.top[0]?.score||0).padStart(4,'0'));
 write('footR',status==='server'?tr('LOCAL BOOTH  /  DUAL SCREEN','离线展台   /   双屏'):status==='memory'?tr('THIS SESSION ONLY','仅本次会话'):tr('OFFLINE  /  THIS DEVICE','本机离线运行'));
 if(!board)return;
 write('count',tr('Runs today  ','今日总局数  ')+scores.count);
 write('boardType',tr('Anonymous scores · Resets daily','匿名成绩 · 每日重置'));
 write('empty',tr('The first run sets the score to beat.','来吧，留下今天的第一条成绩。'));
 $('empty').hidden=!!scores.top.length;
 $('rows').replaceChildren();
 for(const [i,v] of scores.top.entries()){
   const row=document.createElement('tr');
   for(const value of [String(i+1).padStart(2,'0'),'#'+String(v.n).padStart(3,'0'),v.score,v.hits+'/12',v.centers,v.streak]){
    const d=document.createElement('td');d.textContent=value;row.append(d)
   }
   $('rows').append(row);
 }
}
async function refresh(nums=null,shots=null){
 if(pending&&!nums)return;
 const d=day(),requestId=runId();
 lastRefresh=performance.now();pending=true;
 if(remote){
  try{
   const init={cache:'no-store',signal:AbortSignal.timeout(2400)};
   if(shots)Object.assign(init,{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({id:requestId,course:Ray.config.id,shots})});
   const response=await fetch('/scores',init);
   if(!response.ok)throw Error('scoreboard unavailable');
   const value=await response.json();
   if(!safeScore(value))throw Error('invalid score');
   status='server';scores=value;pending=false;redrawRank();return;
  }catch{status='device'}
 }
 scores=local();
 if(nums) {scores=Ray.ranked(scores,nums);scores.day=d;remember(scores)}
 redrawRank();pending=false
}
function updateActions(){
 const busy=['play','feedback','ready'].includes(m.state);
 write('action',m.paused?tr('Resume','继续'):busy?tr('Fire','发射'):m.state==='result'?tr('New run','再来一局'):tr('Start run','开始挑战'));
 write('pause',m.paused?tr('Resume','继续'):tr('Pause','暂停'));
 $('pause').disabled=!busy;
 $('scores').disabled=busy;
 $('help').disabled=busy;
 $('field').setAttribute('aria-label',tr('Tap when the dotted beam meets the gold ring.','光束与金色圆环重合时，点按发射。'));
}
function updateText(){
 document.documentElement.lang=lang==='zh'?'zh-CN':'en';
 write('mode',tr('OPTICAL ARCADE','光学街机'));
 write('lang',tr('中文','EN'));$('lang').lang=lang==='zh'?'en':'zh-CN';
 write('scores',board?tr('Play','游戏'):tr('Top runs','排行榜'));
 write('boardTitle',tr("Today's top runs",'今日排行榜'));
 write('bestTitle',tr("TODAY’S BEST",'今日最高'));
 write('footL',tr('12 SHOTS   /   ABOUT 30 SEC','12 次发射   /   约 30 秒'));
 write('back',tr('Back to play','返回游戏'));
 write('guideTitle',tr('Time the reflection','抓住反射时机'));
 $('help').setAttribute('aria-label',tr('How to play','玩法说明'));
 write('guide1',tr('Tap the playfield or press Space when the moving beam crosses the gold ring. Each shot gives you two full chances to line it up. You can fire only once.','移动的光束经过圆环时点击画面或按空格。每个目标至少有两次完整的瞄准机会，但只能发射一次。'));
 write('guide2',tr('A hit earns 60. The bright center earns 100. Consecutive hits add 10 more each time, up to 50 bonus points per shot. P pauses the run.','命中得 60 分，正中靶心得 100 分。连续命中每次再多加 10 分，单发最多加 50 分。按 P 暂停。'));
 write('guide3',tr('Twelve shots, the same course for everyone. Scores stay on this device. No names are collected. The result screen resets after 20 seconds.','每局 12 发，所有人挑战同一套关卡。匿名成绩只保留在本机。结算画面 20 秒后重置。'));
 write('guideClose',tr('Got it','知道了'));
 $('labels').replaceChildren();
 for(const txt of (lang==='zh'?['名次','局号','得分','命中','靶心','连中']:['Rank','Run','Score','Hits','Centers','Streak'])){
   const th=document.createElement('th');th.textContent=txt;$('labels').append(th)
 }
 redrawRank();updateActions()
}
function transition(type,game){
 if(type==='finish'){
   write('live',tr('Run complete. Score ','本局得分 ')+game.numbers.score);
   refresh({...game.numbers},game.shots.map(q=>q.ms));
 }else if(type==='start'||type==='reset')write('live','');
 else if(type==='shot')write('live',tr('Shot ','第 ')+(game.idx+1)+tr('  Points ',' 发，得分 ')+game.last.points);
 updateActions();
}
const m=new Ray.Machine(transition);
function resize(){
 w=compact.matches?640:1152;h=compact.matches?822:612;
 const ratio=Math.max(1,Math.min(2,window.devicePixelRatio||1));
 $('field').width=Math.round(w*ratio);$('field').height=Math.round(h*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);
 draw();
}
function draw(){if(!board)Ray.paint(ctx,m,w,h,{lang})}
function showBoard(visible){
 if(['play','feedback','ready'].includes(m.state))return;
 board=visible;
 if(m.state==='result')m.reset();
 $('board').hidden=!visible;$('game').hidden=visible;
 $('back').hidden=separate&&visible;
 updateText();if(visible)refresh();else resize();
}
let lastInput=-9999;
function fire(){
 const now=performance.now();
 if(now-lastInput<80||board||$('guide').open||document.hidden)return;
 lastInput=now;
 // Grade the visible steering position, not a future animation frame.
 const before=m.state;m.press();
 if(before!==m.state||m.paused)time=now;
 draw()
}
$('fire').onclick=e=>{if(e.detail===0)fire()};
$('fire').onpointerdown=$('field').onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 e.preventDefault();fire()
};
$('lang').onclick=()=>{lang=lang==='en'?'zh':'en';updateText();draw();$('lang').blur()};
$('pause').onclick=()=>{m.pause();time=performance.now();draw();$('pause').blur()};
$('help').onclick=()=>$('guide').showModal();
$('guideClose').onclick=()=>$('guide').close();
$('guide').onclose=()=>$('help').blur();
$('scores').onclick=()=>{showBoard(!board);$('scores').blur()};
$('back').onclick=()=>showBoard(false);
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||$('guide').open)return;
 if(board){if(e.code==='Escape')showBoard(false);return}
 if(e.code==='KeyP'||e.code==='Escape'){
    e.preventDefault();if(!e.repeat)m.pause();time=performance.now();draw();return
 }
 if(e.code==='Space'||e.code==='Enter'){
   if(e.target.tagName==='BUTTON'&&e.target.id!=='fire')return;
   e.preventDefault();if(!e.repeat)fire()
 }
});
let blurAt=0;
function maybePause(){
 blurAt=performance.now();
 if(!m.paused&&['play','feedback','ready'].includes(m.state))m.pause();
 draw()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)maybePause();
 else{time=performance.now();if(time-blurAt>45000)m.reset();refresh();draw()}
});
window.addEventListener('blur',maybePause);
window.addEventListener('resize',resize);
window.addEventListener('storage',e=>{if(!remote&&e.key===stKey){scores=local();redrawRank()}});
let lastFrame=0;
function frame(now){
 if(!document.hidden && !$('guide').open){
   if(board){if(now-lastRefresh>=2400)refresh()}
   else if(!m.paused){
     const gap=Math.max(0,now-time);
     if(gap>380&&['play','ready','feedback'].includes(m.state))m.pause();
     else m.advance(gap);
     if(m.state==='play'||m.state==='feedback'||now-lastFrame>32){draw();lastFrame=now}
   }
   if(m.paused&&now-lastInput>60000&&now-blurAt>60000){m.reset();draw()}
   if(!board&&now-lastRefresh>60000&&!pending)refresh()
 }
 time=now;requestAnimationFrame(frame)
}
showBoard(board);resize();refresh();requestAnimationFrame(frame);
})();
