// Deterministic, clearly labelled replay using the production game engine and renderer.
// node tests/demo.cjs [--video] uses the locally supplied @napi-rs/canvas and FFmpeg.
const {createCanvas}=require(process.env.CANVAS_PACKAGE || '@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
for(const name of ['course','engine','draw'])require('../project/web/'+name+'.js');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'entry'),check=path.join(root,'checks');fs.mkdirSync(out,{recursive:true});fs.mkdirSync(check,{recursive:true});
const fps=30,msf=1000/fps;
const target=Ray.config.levels.map(s=>{
 const hits=[];
 for(let t=0;t<Ray.config.limit;t++){
  if(Ray.grade(s,t,0).points){
   if(!hits.length || hits.at(-1)[1]<t-1)hits.push([t,t]);else hits.at(-1)[1]=t;
  }
 }
 return hits;
});
function gesture(i,run){
 const [a,b]=target[i][(i+run)%3===0?1:0];
 if(i===4&&!run)return b+61;
 if(i===9&&!run)return null;
 if(i===7&&run)return a-63;
 const frac=[.5,.22,.51,.47,.19,.75,.42,.48,.64,.3,.7,.5][(i+3*run)%12];
 return Math.floor(a+(b-a)*frac)
}
const screen=createCanvas(1600,900),c=screen.getContext('2d'),tile=createCanvas(1152,612);
const white='#eef7ff',muted='#a7bcd6',accent='#6afbd0',gold='#ffbe52';
function rect(x,y,w,h,fill,r=0){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function text(x,y,what,size,fg=white,weight=700,align='left',italic=false){
 c.fillStyle=fg;c.font=(italic?'italic ':'')+weight+' '+size+'px Arial';c.textAlign=align;c.textBaseline='middle';
 const width=c.measureText(what).width;if(align==='left'&&width+x>1576)throw Error(what+' exceeds frame');
 c.fillText(what,x,y);
}
let rank={count:0,top:[],day:'sample'},run=0,lastHit=-1000,lastPlay=-1,endStart=0,now=0;
const samples=[];
const m=new Ray.Machine((type,engine)=>{
 if(type==='shot')lastHit=now;
 if(type==='finish'){endStart=now;rank=Ray.ranked(rank,engine.numbers);samples.push({player:run+1,...engine.numbers,shots:engine.shots.map(q=>q.ms)})}
});
function stamp(t){
 let title,desc;
 if(t<4600){title='One button. A moving beam. Twelve shots.';desc='Tap when the reflected beam crosses the gold ring.'}
 else if(run===0&&m.state!=='result'){
    if(m.idx<4){title='The center scores 100. The outer ring scores 60.';desc='Each target gives you at least two complete passes, but only one tap.'}
    else if(m.idx<9){title='Keep the streak for a bigger score.';desc='A miss breaks the streak. Each consecutive hit adds 10 points, up to a 50-point bonus.'}
    else {title='Wait too long and the target moves on.';desc='Even without input, a run finishes in just over 30 seconds.'}
 }else if(run===0){title='Your score is in. Pass it to the next player.';desc='No name, profile, or sign-in. A new run starts from zero on the exact same course.'}
 else if(m.state!=='result'){
    if(m.idx<5){title='Same targets. A fresh challenge.';desc='Python precomputes the timing windows. The mirror reflects the incoming ray toward the active beam position.'}
    else if(m.idx<9){title='The scoreboard works without Wi-Fi.';desc='On the booth computer, the optional Python service recalculates each score from the shot times.'}
    else {title='A fair comparison, down to the millisecond.';desc='Python and JavaScript agree on all 25,200 possible shot times. This is a software test, not a human trial.'}
 }else {title='One computer, two screens, no player data required.';desc='Scoring and course tools checked with PyCharm. Tested over 10,000 simulated rounds, including idle resets.'}
 rect(0,0,1600,900,'#050e20');
 rect(40,31,11,44,accent,3);text(66,55,'RAYSHIFT',38,white,900,'left',true);
 text(332,55,'OPTICAL ARCADE    /    EVENT MINI GAME',18,muted);
 text(1556,55,'GAMEPLAY REPLAY   •   SIMULATED INPUTS',17,muted,700,'right');
 Ray.paint(tile.getContext('2d'),m,1152,612,{lang:'en'});
 c.save();c.beginPath();c.roundRect(40,110,1152,612,19);c.clip();c.drawImage(tile,40,110);c.restore();
 rect(1218,110,342,612,'#0c1f36',19);
 text(1246,158,'LOCAL TOP RUNS',23,white,800);
 text(1246,193,'DEMO SESSION',15,muted);
 for(let i=0;i<3;i++){
   const y=247+73*i,entry=rank.top[i];
   rect(1244,y-28,290,56,i===0?'#213449':'#10273e',10);
   text(1262,y,'0'+(i+1),18,i===0?gold:muted,800);
   text(1315,y,entry?'Run '+entry.n:'—',19,entry?white:muted);
   text(1514,y,entry?entry.score:'—',26,entry?(i===0?gold:accent):muted,800,'right')
 }
 text(1246,497,'INPUT',15,muted);
 const tap=t-lastHit<230&&m.last&&m.last.ms!==null&&m.state==='feedback';
 rect(1244,525,290,87,tap?accent:'#18354a',13);
 text(1389,569,tap?'TAP':m.state==='result'?'FINISHED':m.state==='intro'?'READY':'WAIT',30,tap?'#071a24':white,900,'center');
 text(1246,661,'ONE-BUTTON CONTROL',16,muted);
 text(1246,688,'Touch, mouse or keyboard',18,white,600);
 text(42,788,title,38,white,800);text(44,848,desc,24,muted,500)
}
function simulate(t){
 if(t>=4600&&m.state==='intro'){m.press();lastPlay=t}
 if(run===0&&m.state==='result'&&t-endStart>=4100){run=1;m.press();lastPlay=t}
 let dt=t-previous;
 if(t===lastPlay)dt=0;
 if(m.state==='play'){
   const hit=gesture(m.idx,run);
   if(hit!==null&&m.elapsed<=hit&&m.elapsed+dt>=hit){
      const step=hit-m.elapsed;
      m.advance(step);m.press();dt-=step
   }
 }
 m.advance(dt)
}
let previous=0;
async function render(){
 const video=process.argv.includes('--video');
 const encode=video?spawn(process.env.FFMPEG_EXE||'ffmpeg',['-hide_banner','-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1600x900','-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-threads','2','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'RayShift-Demo.mp4')],{windowsHide:true,stdio:['pipe','inherit','inherit']}):null;
 const shots=[5,230,426,739,967,1191],exit=video?once(encode,'exit'):null;
 let frame=0,resultSeen=false;
 for(;frame<fps*80;frame++){
   now=frame*msf;simulate(now);previous=now;
   const resultFrame=run===1&&m.state==='result'&&!resultSeen;
   if(video||shots.includes(frame)||resultFrame)stamp(now);
   if(shots.includes(frame)||resultFrame)fs.writeFileSync(path.join(check,(resultFrame?'end':'preview'+frame)+'.png'),screen.toBuffer('image/png'));
   if(resultFrame)resultSeen=true;
   if(video&&!encode.stdin.write(screen.data()))await once(encode.stdin,'drain');
   if(resultSeen&&now-endStart>5800)break;
 }
 if(video){encode.stdin.end();const [code]=await exit;if(code)throw Error('video output failed')}
 if(samples.length!==2||!resultSeen)throw Error('Incomplete demo');
 console.log('duration',(frame+1)/fps,'replay data',JSON.stringify(samples));
 fs.writeFileSync(path.join(check,'replay.json'),JSON.stringify({fps,frames:frame+1,samples},null,2));
}
render().catch(e=>{console.error(e.message);process.exitCode=1});
