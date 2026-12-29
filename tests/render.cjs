"use strict";
const {createCanvas}=require(process.env.CANVAS_PACKAGE || "@napi-rs/canvas");
const fs=require("node:fs"),path=require("node:path");
for(const name of ['course','engine','draw'])require("../project/web/"+name+".js");
const output=path.join(__dirname,"../checks");
fs.mkdirSync(output,{recursive:true});
for(const [w,h,lang,mode] of [[1152,612,'en','intro'],[640,822,'en','intro'],[1152,612,'en','result'],[640,822,'zh','result'],[1152,612,'zh','shot'],[640,822,'en','shot']]){
 const stage=createCanvas(w,h),c=stage.getContext('2d'),m=new Ray.Machine();
 m.advance(1530);
 if(mode!=='intro'){
  m.press();m.advance(850);
  for(let i=0;i<(mode==='result'?12:7);i++){
   let times=[];for(let t=1;t<2100;t++)if(Ray.grade(m.spec,t,0).grade==='center')times.push(t);
   m.advance(i%4===0?210:(times[3]||500));m.press();m.advance(360);
  }
  if(mode==='shot')m.advance(630);else m.advance(1300);
 }
 Ray.paint(c,m,w,h,{lang});
 fs.writeFileSync(path.join(output,mode+w+".png"),stage.toBuffer('image/png'));
}
console.log('Generated six reference frames for layout review.');
