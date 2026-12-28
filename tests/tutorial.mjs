import fs from 'node:fs';
import assert from 'node:assert/strict';
const ids=new Map(),handlers=new Map();
const context=new Proxy({measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8ClampedArray(4)})},{get:(o,k)=>o[k]??(()=>{})});
class Element {
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style={setProperty(){},removeProperty(){}};this.dataset={};this.children=[];this.hidden=false;this.value='';this.textContent='';this._classes=new Set();this.classList={add:(...a)=>a.forEach(x=>this._classes.add(x)),remove:(...a)=>a.forEach(x=>this._classes.delete(x)),contains:x=>this._classes.has(x),toggle:(x,b)=>{let yes=b??!this._classes.has(x);yes?this._classes.add(x):this._classes.delete(x);return yes}};this.listeners={};}
 set className(v){this._classes=new Set(String(v).split(/\s+/).filter(Boolean))} get className(){return [...this._classes].join(' ')} get firstChild(){return this.children[0]} click(){for(const fn of this.listeners.click||[])fn();this.onclick?.();}
 set id(v){this._id=v;ids.set(v,this)} get id(){return this._id}
 append(...a){for(const x of a){if(typeof x==='object'){x.parentElement=this;}this.children.push(x)}} appendChild(x){this.append(x);return x} prepend(...a){this.children.unshift(...a)} before(){} after(){} insertBefore(x){this.append(x)} replaceChildren(...a){this.children=[];this.append(...a)} remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);if(this.id)ids.delete(this.id)}
 addEventListener(n,f){(this.listeners[n]??=[]).push(f)} setAttribute(){} removeAttribute(){} getAttribute(){return null} add(x){this.append(x);if(!this.value)this.value=x.value}
 querySelector(q){return get(q)} querySelectorAll(){return []} closest(){return this} getBoundingClientRect(){return {x:0,y:0,left:0,top:0,right:960,bottom:540,width:960,height:540}} getContext(){return context} focus(){} scrollIntoView(){}
}
function get(id){if(!ids.has(id)){let e=new Element();ids.set(id,e);e.parentElement=new Element();}return ids.get(id)}
globalThis.document={body:new Element('body'),head:new Element('head'),visibilityState:'visible',getElementById:get,querySelector:get,querySelectorAll:()=>[],createElement:x=>new Element(x),createElementNS:(_,x)=>new Element(x),createTextNode:x=>String(x),addEventListener:(n,f)=>handlers.set(n,f)};
globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.Image=class{set src(v){this._src=v}};globalThis.ResizeObserver=class{observe(){}};globalThis.requestAnimationFrame=()=>0;globalThis.cancelAnimationFrame=()=>{};globalThis.Option=class{constructor(t,v){this.textContent=t;this.value=v}};globalThis.location={reload(){},href:'http://localhost/'};globalThis.confirm=()=>true;
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const path=process.cwd()+'/src/game.js';
const code=fs.readFileSync(path,'utf8');

const hook=`
export function runTests(){
 const checks=[],check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 beginNewCareer('BOS');
 Math.random=()=>.5;
 managerData.tutorialCompleted=[0,3,3,999,-1,'2'];
 seasonPanel.replaceChildren();renderTutorial();
 const cards=seasonPanel.children.filter(n=>n.className.includes('rh-tutorial-lesson'));
 check(cards.length===12,'twelve compact tutorial lessons');
 check(cards.every((card,i)=>String(card.dataset.lessonIndex)===String(i)),'one stable index per lesson');
 check(cards[0].children[0].textContent.includes('2 COMPLETED')&&cards[3].children[1].textContent.startsWith('✓ '),'valid previous completion preserved; invalid and duplicate entries excluded');
 const btn=(root,label)=>root.children.find(x=>x.tagName==='BUTTON'&&x.textContent===label);
 const completedBefore=JSON.stringify(managerData.tutorialCompleted);
 btn(cards[1],'Swipe down while holding Pass').click();
 check(JSON.stringify(managerData.tutorialCompleted)===completedBefore,'wrong answer does not award progress');
 btn(cards[1],'Swipe up while holding Pass').click();
 check(managerData.tutorialCompleted.length===3&&managerData.tutorialCompleted.includes(1),'correct answer records unique valid progress');
 btn(cards[1],'Swipe up while holding Pass').click();
 check(managerData.tutorialCompleted.length===3&&cards.every(c=>c.children[0].textContent.includes('3 COMPLETED')),'repeat answer idempotent; progress updates all pages');
 check(cards[1].children[1].textContent.startsWith('✓ '),'correct answer marks lesson complete');
 check(tutorialLessons.slice(0,4).map(x=>x.mode).join(',')==='shooting,passing,defense,scrimmage','original practice tutorial routes preserved');
 const raw=localStorage.getItem(CAREER_SAVE_KEY),saved=decodeCareerSave(raw);
 check(saved.managerData.tutorialCompleted.length===3&&saved.managerData.tutorialCompleted.includes(1),'completion progress stored in career autosave');
 seasonPanel.replaceChildren();renderPracticeMenu();
 const grid=seasonPanel.children[0];
 check(grid.children.length===2&&btn(grid.children[0],'INDIVIDUAL PRACTICE')&&btn(grid.children[1],'TEAM PRACTICE'),'approved main practice selection stays at two choices');
 seasonPanel.replaceChildren();renderPracticeMenu(true);
 const team=seasonPanel.children[0];
 check(team.children.length===3&&btn(team.children[0],'5V5 SCRIMMAGE')&&btn(team.children[1],'CREATE NEW PLAY')&&btn(team.children[2],'PLAYBOOK'),'three approved team practice options unchanged');
 return checks;
}
`;
const temp=path.replace('game.js','game.test-tutorial-temp.mjs');fs.writeFileSync(temp,code+hook);
try {const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
