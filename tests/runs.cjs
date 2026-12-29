'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
require('../project/web/course.js');require('../project/web/engine.js');
const {config,Machine,aim,grade,empty,tally,ranked}=globalThis.Ray;
const labels=[],targets=[];
for(const [i,level] of config.levels.entries()){
 let best=Infinity,bestMs=0,slotCount=0,active=false;
 for(let t=0;t<config.limit;t++){
  const d=Math.abs(aim(level,t)-level.y);
  const s=grade(level,t,0);
  labels.push({hit:'h',center:'c',miss:'m'}[s.grade]);
  if(d<best){best=d;bestMs=t}
  if(s.points&&!active)slotCount++;
  active=!!s.points;
  // Reflection using the rendered mirror tangent in both aspect ratios.
  for(const [span,amp] of [[699,(612-79-98)*.374],[397,(822-104-143)*.374]]){
    const angle=Math.atan2(aim(level,t)*amp,span);
    const tangent=(angle-Math.PI/2)/2;
    assert.ok(Math.abs(span*Math.tan(2*tangent+Math.PI/2)/amp-aim(level,t))<1e-9);
  }
 }
 assert.ok(slotCount>=2);targets.push(bestMs)
}
const dest=path.resolve(__dirname,'../checks');fs.mkdirSync(dest,{recursive:true});
fs.writeFileSync(path.join(dest,'hit-zones.txt'),labels.join(''));
const summaries=[];
let seed=29;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
let finished=0;
const machine=new Machine((type,g)=>{if(type==='finish'){finished++;assert.equal(g.shots.length,12)}});
let daily={count:0,top:[],day:'offline'};
let longest=0;
for(let j=0;j<10000;j++){
 const m=machine;assert.equal(m.state,'intro');assert.deepEqual(m.numbers,empty());assert.equal(m.shots.length,0);
 m.press();m.press();assert.equal(m.state,'ready');m.advance(850);
 let oracle=empty(),elapsed=850;
 const played=[];
 for(let i=0;i<12;i++){
  assert.equal(m.idx,i);assert.equal(m.state,'play');
  const t=j===0?targets[i]:j===1?null:random()<.16?null:Math.floor(random()*config.limit);
  played.push(t);
  m.pause();m.advance(1000);assert.equal(m.elapsed,0);m.press();assert.equal(m.paused,false);
  m.advance(t===null?config.limit:t);m.press();m.press();
  elapsed+=(t===null?config.limit:t)+config.hold;
  oracle=tally(oracle,grade(config.levels[i],t,oracle.chain));
  assert.equal(m.state,'feedback');assert.equal(m.shots.length,i+1);
  m.advance(config.hold)
 }
 longest=Math.max(elapsed,longest);assert.deepEqual(m.numbers,oracle);assert.equal(m.state,'result');
 assert.equal(finished,j+1);
 if(j===0)assert.equal(m.numbers.score,1650);
 if(j===1)assert.equal(m.numbers.score,0);
 if(j<128)summaries.push({played,...m.numbers});
 daily=ranked(daily,m.numbers);
 m.press();assert.equal(m.state,'result');m.advance(20000);
}
assert.equal(longest,30370);assert.equal(daily.count,10000);assert.equal(daily.top.length,10);
assert.equal(daily.top[0].score,1650);
let x=new Machine();x.press();x.advance(30370);assert.equal(x.state,'result');x.advance(700);x.press();assert.equal(x.state,'ready');assert.equal(x.shots.length,0);
for(let fps of [24,30,60,90,120]){
 const q=new Machine();q.press();for(let i=0;i<=fps*31;i++)q.advance(1000/fps);
 assert.equal(q.state,'result');assert.equal(q.shots.length,12);
}
fs.writeFileSync(path.join(dest,'cross-tests.json'),JSON.stringify(summaries));
console.log('10,000 consecutive engine runs, 120,000 shots and 5 frame-rate checks passed. Max active duration',longest,'ms. Cross-language cases',labels.length);
