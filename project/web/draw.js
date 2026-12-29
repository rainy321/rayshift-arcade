// All artwork is rendered from geometry. A vertical ray hits the center
// of a flat mirror. Its tangent bisects the incoming and outgoing headings.
(function(root) {
'use strict';
const tau=2*Math.PI, ink='#071224', off='#f1f8ff', slate='#91a9c4',
  blue='#82adfb',mint='#6afbd0',gold='#ffbe52',miss='#ff8877';
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
function paint(c,game,w,h,opts={}) {
 const mobile=w<h, cn=opts.lang==='zh', tr=(a,b)=>cn?b:a;
 const {levels,limit}=root.Ray.config;
 const label=(x,y,v,size,col=off,align='left',weight=700,face='Arial',slant=false)=>{
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;
    c.font=(slant?'italic ':'')+weight+' '+size+'px '+face+', "Microsoft YaHei", sans-serif'; c.fillText(String(v),x,y);
 };
 const glow=(amount,col)=>{c.shadowColor=col;c.shadowBlur=amount};const none=()=>{c.shadowBlur=0};
 const box=(x,y,W,H,color,r=0,border=null,lw=1)=>{
   c.beginPath(); if(r) c.roundRect(x,y,W,H,r); else c.rect(x,y,W,H);
   if(color){c.fillStyle=color;c.fill()}
   if(border){c.strokeStyle=border;c.lineWidth=lw;c.stroke()}
 };
 const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
 const arc=(x,y,r,col,weight=1,a=0,b=tau)=>{
   c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=weight;c.stroke()
 };
 const line=(x,y,x1,y1,color,weight=1)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=weight;c.strokeStyle=color;c.stroke()
 };
 const poly=(points,col)=>{
   c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill()
 };
 const radial=(x,y,r,col)=>{
  const z=c.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,col);z.addColorStop(1,col.slice(0,7)+'00');
  box(x-r,y-r,r*2,r*2,z);
 };
 const beam=(x,y,X,Y,col,weight)=>{
  line(x,y,X,Y,col+'14',weight*7);line(x,y,X,Y,col+'44',weight*3.5);
  glow(10,col);line(x,y,X,Y,col,weight);none();line(x,y,X,Y,off,Math.max(1,weight*.42));
 };
 const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#0d1d33');bg.addColorStop(.65,'#081528');bg.addColorStop(1,'#0d1c30');
 c.save();c.lineCap='round';c.lineJoin='round';box(0,0,w,h,bg);
 const hm=mobile?143:98, low=h-(mobile?104:79), px=mobile?155:315,
       cy=Math.round((hm+low)*.5),amp=(low-hm)*.374,rail=w-(mobile?88:138),span=rail-px;
 const pad=mobile?30:41;
 radial(px,cy,340,'#03605e53');radial(rail,cy,290,'#37337042');
 for(let x=px%32;x<w;x+=32)line(x,hm,x,low,'#accbf50d');
 for(let y=cy%32;y<low;y+=32)if(y>hm)line(0,y,w,y,'#accbf50d');
 for(let i=0;i<84;i++){
   const x=(i*79+Math.sin(43*i)*81+w)%w,y=hm+(i*113.385)%(low-hm);
   dot(x,y,(i%4)*.25+.5,'#cadfff35')
 }
 for(const x of [pad,w-pad])for(const y of [hm+22,low-22]){
   line(x-5,y,x+5,y,'#5f7c99',1.4);line(x,y-5,x,y+5,'#5f7c99',1.4)
 }
 // Instrument readouts and a shot-by-shot memory strip.
 box(0,0,w,hm,'#081628ed');line(0,hm,w,hm,'#213750',1.4);
 const nums=game.numbers,idx=game.idx,s=game.spec,sz=mobile?18:14,lead=mobile?26:30;
 label(pad,lead,tr('SCORE','得分'),sz,slate);
 label(pad,lead+36,String(nums.score).padStart(4,'0'),mobile?43:40,off,'left',800,'Arial',true);
 label(w-pad,lead,tr('STREAK','连中'),sz,slate,'right');
 label(w-pad,lead+36,'×'+String(nums.chain).padStart(2,'0'),mobile?40:38,nums.chain?mint:off,'right',800,'Arial',true);
 const nDisplay=game.state==='intro'?0:idx+1;
 label(w/2,lead+(mobile?13:1),tr('SHOT  ','第  ')+String(nDisplay).padStart(2,'0')+'  /  12'+(cn?'  发':''),mobile?23:16,off,'center',800);
 const slot=mobile?41:32,sy=mobile?108:61;
 for(let i=0;i<levels.length;i++){
  const x=w/2+slot*(i-6)+3,q=game.shots[i];
  const col=q?(q.grade==='center'?gold:q.points?mint:miss):(i===idx&&game.state!=='intro'?'#abc6ff':'#233954');
  box(x,sy,slot-6,10,col,3);
  if(q&&!q.points)line(x+5,sy+5,x+slot-11,sy+5,ink,2.4);
  if(q&&q.grade==='center')dot(x+slot/2-3,sy+5,2,ink)
 }
 const alpha=game.state==='feedback'?1-game.elapsed/root.Ray.config.hold:0;
 const ty=cy+s.y*amp,ay=cy+game.y*amp,rr=s.radius*amp,phase=game.demo/1000,
   theta=Math.atan2(ay-cy,span),delta=Math.abs(ty-ay),inside=delta<=rr,
   fired=game.state==='feedback',ok=fired && game.last.points>0;
 const aimCol=fired?(ok?mint:miss):inside?mint:'#9edaff';
 // Brushed metal scale behind the receiver.
 const rtop=cy-amp-12,rbot=cy+amp+12;
 box(rail-11,rtop,22,rbot-rtop,'#050c1d',8,'#37506a',1.5);
 box(rail-3,rtop+6,6,rbot-rtop-12,'#1d3850',3);
 line(rail,rtop+10,rail,rbot-10,'#9abbd94a');
 for(let i=-10;i<=10;i++){
   const y=cy+i*amp/10;
   line(rail+18,y,rail+(i%5===0?39:26),y,i%5===0?'#8da9cb':'#53697e',i%5===0?2:1);
   if(!mobile&&i%5===0)label(rail+51,y,String(Math.abs(i)*10).padStart(3,'0'),12,'#7893b0','left',600,'Consolas')
 }
 if(!mobile){
   label(rail-87,hm+25,tr('RECEIVER','接收器'),13,'#aabed9','right',700);
   line(rail-76,hm+25,rail-20,hm+25,'#677c98');line(rail-20,hm+25,rail,rtop,'#677c98')
 }
 // Three optical guides use the same actual projection as the shot.
 poly([[px,cy],[rail,cy-amp],[rail,cy+amp]],'#639df80c');
 for(let j of [-1,0,1]){
   c.setLineDash([4,9]);line(px,cy,rail,cy+j*amp,'#7294bc51');c.setLineDash([]);
 }
 const msize=mobile?74:103;
 dot(px,cy,msize+8,'#07182cdb');arc(px,cy,msize+7,'#263e57',1);
 arc(px,cy,msize,'#476079',2);arc(px,cy,msize-4,'#142d41',5);
 arc(px,cy,msize-18,'#2e5768',1);arc(px,cy,msize*.54,'#244457',2);
 arc(px,cy,msize,'#67e3cd',3,-2.6,-1.8);arc(px,cy,msize,blue,3,.55,1.29);
 for(let i=0;i<84;i++){
   const t=i*tau/84,v=i%7===0?13:5;
   line(px+(msize-v)*Math.cos(t),cy+(msize-v)*Math.sin(t),px+(msize-2)*Math.cos(t),cy+(msize-2)*Math.sin(t),i%7===0?'#7a9ba8':'#355267',i%7===0?2:1)
 }
 if(!mobile){
   label(40,cy-66,tr('MIRROR','反射镜'),14,'#b9ccde');
   label(40,cy-38,((theta-Math.PI/2)*90/Math.PI).toFixed(1)+'°',22,mint,'left',700,'Consolas');
   line(40,cy-12,157,cy-12,'#557286');line(157,cy-12,211,cy-47,'#557286');
 }
 // Light source.
 const by=low-35;
 radial(px,by,79,'#39ffc72b');
 box(px-36,by,72,30,'#11263c',7,'#54758c',2);box(px-26,by-9,52,15,'#385675',3);
 box(px-17,by-13,34,10,mint,3);box(px-10,by-13,20,7,off,2);
 for(let i=-2;i<=2;i++)line(px+10*i,by+12,px+10*i,by+21,'#8cabc1',3);
 beam(px,by-12,px,cy,mint,3.5);
 poly([[px-7,by-40],[px,by-49],[px+7,by-40],[px,by-44]],'#e3ffff');
 // The aim line is not the actual impulse until the player taps.
 if(fired&&game.last.grade!=='late')beam(px,cy,rail,ay,aimCol,4+alpha*2);
 else{
   line(px,cy,rail,ay,aimCol+'10',10);line(px,cy,rail,ay,aimCol+'49',2);
   c.setLineDash([8,10]);c.lineDashOffset=-((game.elapsed+game.demo)*.032)%18;
   line(px,cy,rail,ay,aimCol,2.7);c.setLineDash([]);c.lineDashOffset=0;
 }
 radial(px,cy,msize*.76,'#16e2c44d');
 c.save();c.translate(px,cy);c.rotate((theta-Math.PI/2)/2);
 const half=msize*.68;
 box(-half,-8,half*2,17,'#264662',6,'#6d9bb2',1);
 box(-half,-8,half*2,8,'#70cfee',4);line(-half+5,-6,half-5,-6,'#edfcff',3);
 for(let x of [-half,half]){dot(x,0,9,'#4d708c');dot(x,0,6,'#132b42');dot(x,0,2.3,off)}
 c.restore();
 glow(13,mint);dot(px,cy,9,mint);none();dot(px,cy,5.7,'#fff');
 // Target ring, bullseye and an aim tick, all aligned to normalized units.
 const tc=ok?mint:gold;
 radial(rail,ty,rr*2.8,tc+'51');
 arc(rail,ty,rr+9,tc+'65',1.5);
 for(let j=0;j<4;j++){
  const t0=j*Math.PI/2+Math.PI*.11;arc(rail,ty,rr+8,tc,3,t0,t0+.88)
 }
 dot(rail,ty,rr,'#18202ce8');dot(rail,ty,rr,tc+'30');arc(rail,ty,rr,tc,3.4);
 dot(rail,ty,rr*.34,tc);dot(rail,ty,rr*.17,'#fff3c7');
 for(let dir of [-1,1])line(rail-rr*.76,ty+rr*dir,rail+rr*.76,ty+rr*dir,tc+'a8',1);
 glow(8,aimCol);line(rail-rr-24,ay,rail+rr+7,ay,aimCol,3);none();
 poly([[rail-rr-13,ay],[rail-rr-26,ay-7],[rail-rr-26,ay+7]],aimCol);
 dot(rail,ay,5.2,off);arc(rail,ay,8.8,aimCol,1.7);
 if(game.state==='intro'){
   const lx=rail-rr-(mobile?33:57);
   const msg=tr('HIT THE RING','击中圆环');
   const labelW=cn?93:151;
   box(lx-labelW,ty-50,labelW+9,32,'#0c1d33ef',6);
   label(lx,ty-33,msg,17,gold,'right',800);
   line(lx-2,ty-17,rail-rr-17,ty-17,gold,1.2);
   const f=cap((Math.sin(phase*3.6)+1)/2,0,1);arc(rail,ty,rr+12+9*f,'#ffcc6850',1);
 }
 if(fired) {
  const x=px+span*.55,y=cy-amp*.7;
  const word={hit:tr('HIT','命中'),center:tr('BULLSEYE','正中靶心'),miss:tr('MISS','偏离'),late:tr('TIME','超时')}[game.last.grade];
  const text=word+(ok?'  +'+game.last.points:'');
  c.globalAlpha=cap(alpha*4,0,1);
  label(x,y-(1-alpha)*19,text,mobile?24:32,ok?mint:miss,'center',900,'Arial',true);
  if(ok)for(let i=0;i<13;i++){
   const a=i*2.4,r=rr+10+(1-alpha)*(23+(i%5)*12);
   line(rail+Math.cos(a)*r,ty+Math.sin(a)*r,rail+Math.cos(a)*(r+9),ty+Math.sin(a)*(r+9),i%2?mint:gold,2.4)
  }
  c.globalAlpha=1;
 }
 // Time bar and play prompt.
 const left=game.state==='play'?1-game.elapsed/limit:game.state==='feedback'?0:1;
 box(0,low,w,h-low,'#081628');
 box(0,low,w,4,'#1d354f');box(0,low,w*left,4,left<.22?miss:mint);
 const centerY=(h+low)*.5+3;
 if(!mobile){
   label(pad,centerY,tr('ONE TAP PER SHOT','每发一次机会'),14,slate);
   label(w-pad,centerY,tr('CENTER  +100','正中  +100'),14,gold,'right');
 }
 const msg=game.state==='intro'?tr('Tap when the beam meets the ring','光束扫过圆环时，按下发射'):
           game.state==='ready'?tr('GET READY','准备'):fired?
           (ok?tr('Locked in','命中'):tr('Next receiver','下一个目标')):inside?tr('FIRE NOW','现在发射'):tr('Line up the beam','瞄准圆环');
 label(w/2,centerY,msg,mobile?27:23,(inside&&game.state==='play')?mint:off,'center',800);
 if(game.state==='ready'||game.paused){
  box(0,0,w,h,'#040d20cf');
  label(w/2,h*.45,game.paused?tr('PAUSED','已暂停'):tr('GET READY','准备'),mobile?57:68,off,'center',900,'Arial',!cn);
  label(w/2,h*.56,game.paused?tr('Tap to continue','点击继续'):tr('12 shots  /  One tap each','12 发，每发一次机会'),mobile?23:25,mint,'center',700)
 }
 if(game.state==='result'){
  box(0,hm,w,h-hm,'#081628');
  const mid=w/2;
  const name=nums.centers>=8?tr('LASER FOCUS','精准之眼'):nums.hits>=9?tr('BEAM MASTER','稳稳命中'):nums.hits>=5?tr('QUICK DRAW','反应敏捷'):tr('WARMING UP','渐入佳境');
  radial(mid,cy,w*.37,'#2d82702f');
  label(mid,hm+65,tr('FINAL SCORE','本局得分'),mobile?23:19,mint,'center');
  label(mid,hm+(mobile?162:147),nums.score,mobile?118:110,off,'center',900,'Arial',true);
  label(mid,hm+(mobile?250:221),name,mobile?36:31,gold,'center',900,'Arial',!cn);
  const by2=hm+(mobile?358:316), gap=mobile?w*.32:220;
  for(const [i,p] of [[-1,[tr('HITS','命中'),nums.hits+'/12']],[0,[tr('BULLSEYES','正中靶心'),nums.centers]],[1,[tr('BEST STREAK','最长连中'),nums.streak]]]){
    const x=mid+i*gap;
    label(x,by2-20,p[0],mobile?18:16,slate,'center');
    label(x,by2+21,p[1],mobile?40:36,off,'center',800)
  }
  label(mid,h-(mobile?119:84),tr('Pass it on. Same course, next player.','同一套关卡，交给下一位挑战。'),mobile?22:21,off,'center',700);
  label(mid,h-(mobile?61:39),tr('Reset in ','自动重置还剩 ')+Math.ceil((20000-game.elapsed)/1000)+(cn?' 秒':' s'),mobile?19:15,slate,'center',600)
 }
 c.restore();
}
root.Ray.paint=paint;
})(globalThis);
