import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../src/controls.js',import.meta.url),'utf8');
const {courtViewport,courtPointFromScreen,shotMeterPlacement}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
for(const [left,top,width,height] of [[0,0,960,540],[21,87,1238,588],[8,44,828,338],[8,39,651,275],[60,30,800,700]]){
 const rect={left,top,width,height,right:left+width,bottom:top+height};
 const scale=Math.min(width/960,height/540),ox=left+(width-scale*960)/2,oy=top+(height-scale*540)/2;
 for(const p of [{x:110,y:270},{x:850,y:100},{x:480,y:270}]){
  const screen={x:ox+p.x*scale,y:oy+(p.y-15)*scale},logical=courtPointFromScreen(rect,screen.x,screen.y);
  assert(Math.abs(logical.x-p.x)<1e-8);assert(Math.abs(logical.y+15-p.y)<1e-8);
  const m=shotMeterPlacement(rect,p);assert(m.left>=left&&m.left+m.width<=rect.right);
  assert(Math.abs(m.left-ox-p.x*scale)<=27*scale+m.width+2 || Math.abs(m.left-(rect.right-m.width-2))<1e-8);
 }
}
console.log('PASS five canvas geometries: letterbox inverse hit test and shot meter anchoring');
const rect={left:8.25,top:42.5,width:827.7,height:337.25,right:835.95,bottom:379.75};
const pw=Math.round(rect.width*2),ph=Math.round(rect.height*2);
const v=courtViewport(rect,pw,ph),logical={x:110,y:270};
const hit=courtPointFromScreen(rect,v.left+logical.x*v.sx,v.top+logical.y*v.sy,pw,ph);
assert(Math.abs(hit.x-logical.x)<1e-8&&Math.abs(hit.y-logical.y)<1e-8);
assert(courtPointFromScreen(rect,rect.left+1,rect.top+rect.height/2,pw,ph).x<0,'letterbox is outside the court');
console.log('PASS fractional CSS rectangle and rounded 2x backing canvas');
