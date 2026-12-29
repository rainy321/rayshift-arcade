// Gameplay is independent of the display resolution. Milliseconds are the
// exchange format shared with the optional Python operator console.
(function(root) {
  "use strict";
  const config = root.RAY_COURSE;
  const {levels,limit,hold} = config;
  const tau = 2 * Math.PI;
  const aim = (spec,ms) => Math.sin(spec.phase + tau * ms / spec.period);
  function grade(spec,ms,chain) {
    if (ms===null) return {grade:"late",points:0,offset:0};
    if (!Number.isInteger(ms) || ms<0 || ms>=limit) throw new RangeError("Shot time");
    const offset = (aim(spec,ms)-spec.y)/spec.radius;
    const error = Math.abs(offset);
    if (error>1) return {grade:"miss",points:0,offset};
    const perfect = error<=.34;
    return {grade:perfect?"center":"hit",points:(perfect?100:60)+Math.min(chain,5)*10,offset};
  }
  const empty=()=>({score:0,hits:0,centers:0,streak:0,chain:0});
  function tally(s,shot) {
    const chain=shot.points?s.chain+1:0;
    return {score:s.score+shot.points,hits:s.hits+Number(shot.points>0),
        centers:s.centers+Number(shot.grade==="center"),streak:Math.max(chain,s.streak),chain};
  }
  class Machine {
    constructor(onChange=()=>{}) {
      this.listener=onChange;
      this.reset(false);
    }
    reset(emit=true) {
      this.state='intro';
      this.paused=false;
      this.elapsed=0;
      this.idx=0;
      this.shots=[];
      this.numbers=empty();
      this.last=null;
      this.demo=0;
      if(emit)this.listener('reset',this);
    }
    get spec(){return levels[this.idx]}
    get y() {
      if (this.state==='intro') return aim(this.spec,this.demo*.67);
      if (this.state==='feedback') return this.last.at;
      return aim(this.spec,this.elapsed);
    }
    pause() {
      if(!['play','feedback','ready'].includes(this.state))return;
      this.paused=!this.paused;
      this.listener(this.paused?'pause':'resume',this);
    }
    press(){
      if(this.paused){this.pause();return}
      if(this.state==='intro' || (this.state==='result' && this.elapsed>=650)){
        this.reset(false);this.state='ready';this.listener('start',this);return;
      }
      if(this.state==='play')this.strike(Math.min(limit-1,Math.floor(this.elapsed)));
    }
    strike(ms) {
      if(this.state!=='play')return;
      const shot=grade(this.spec,ms,this.numbers.chain);
      this.last={...shot,ms,at:aim(this.spec,ms===null?limit:ms)};
      this.shots.push(this.last);
      this.numbers=tally(this.numbers,shot);
      this.state='feedback';
      this.elapsed=0;
      this.listener('shot',this);
    }
    advance(dt) {
      if(this.paused||!Number.isFinite(dt)||dt<0)return;
      if(this.state==='intro'){this.demo=(this.demo+dt)%(this.spec.period/.67);return}
      while(dt>0) {
        const cap={ready:850,play:limit,feedback:hold,result:20000}[this.state];
        if(!cap)break;
        const change=Math.min(cap-this.elapsed,dt);
        this.elapsed+=change; dt-=change;
        if(this.elapsed+1e-7<cap)break;
        if(this.state==='play'){this.strike(null);continue}
        this.elapsed=0;
        if(this.state==='result'){this.reset();return}
        if(this.state==='feedback'){
          if(this.shots.length===levels.length){this.state='result';this.listener('finish',this);continue}
          this.idx++;
        }
        this.state='play';this.listener('level',this);
      }
    }
  }
  function ranked(old,nums){
    const ar=old.top.slice();
    const n=old.count+1;
    ar.push({n,score:nums.score,hits:nums.hits,centers:nums.centers,streak:nums.streak});
    ar.sort((a,b)=>b.score-a.score || b.centers-a.centers || b.streak-a.streak || a.n-b.n);
    return {count:n,top:ar.slice(0,10),day:old.day};
  }
  root.Ray={config,aim,grade,tally,empty,Machine,ranked};
})(globalThis);
