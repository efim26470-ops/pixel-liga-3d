'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('./music.js');
const fake=()=>{
 let active=0, peak=0,calls=0, schedule=null, created=0, ctx;
 const live=new Map(),l={};
 function parameter(){return{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}}}
 function node(){return{connect(){},disconnect(){},gain:parameter(),frequency:parameter(),Q:parameter()}}
 class Audio{
  constructor(){created++;ctx=this;this.currentTime=0;this.sampleRate=12000;this.state='suspended';this.destination=node();}
  createGain(){return node()}
  createBuffer(){return{getChannelData:()=>new Float32Array(4000)}}
  createBiquadFilter(){return node()}
  createOscillator(){const s=node();s.start=()=>{calls++;active++;peak=Math.max(peak,active);};s.stop=t=>live.set(s,t);return s;}
  createBufferSource(){return this.createOscillator()}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
 }
 const doc={hidden:false,addEventListener:(k,f)=>{l[k]=f;},removeEventListener:k=>{delete l[k];}};
 const options={AudioContext:Audio, document:doc,
  setInterval:cb=>{schedule=cb;return 0;},clearInterval:()=>{schedule=null;}};
 function elapse(n){
  for(let i=0;i<n;i++){
   ctx.currentTime+=.025;
   for(const [s,t] of live)if(t<=ctx.currentTime){active--;live.delete(s);s.onended?.();}
   schedule?.();
  }
 }
 return{options,elapse,doc,l,counts:()=>({created,peak,calls})};
};
test('three distinct original playlists with two bilingual tracks each',()=>{
 assert.equal(M.lists.length,3);
 assert.equal(new Set(M.lists.map(l=>l.id)).size,3);
 const tracks=M.lists.flatMap(l=>l.tracks);
 assert.equal(tracks.length,6);
 assert.equal(new Set(tracks.map(t=>t.id)).size,6);
 assert(tracks.every(t=>t.name&&t.nameEn&&t.bpm>=90&&t.melody.length===4));
});
test('controls do not create or start sound until play; switch tracks and cap voice count',async()=>{
 const f=fake(),player=M.create(f.options),seen=[];
 player.onChange(s=>seen.push(s.trackId));
 assert.equal(player.current().playing,false);
 assert.equal(player.setList('garage'),true);
 assert.equal(player.setList('wrong'),false);
 assert.equal(f.counts().created,0);
 assert.equal(player.current().trackId,'underpass');
 assert.equal(await player.play(),true);
 f.elapse(1900);
 assert.equal(player.current().trackId,'late-shift');
 assert(f.counts().peak<=64&&f.counts().peak>=1);
 assert.equal(player.next().trackId,'underpass');
 assert.equal(player.setVolume(5),1);
 assert.equal(player.setVolume(-1),0);
 assert(seen.includes('late-shift'));
 player.pause();
 const count=f.counts().calls;
 f.elapse(120);
 assert.equal(f.counts().calls,count);
 await player.dispose();
 assert.equal(player.current().available,false);
});
test('background visibility pauses scheduling and avoids an unbounded note queue',async()=>{
 const f=fake(),p=M.create(f.options);await p.play();f.elapse(55);
 f.doc.hidden=true;f.l.visibilitychange();const before=f.counts().calls;f.elapse(1300);
 assert.equal(f.counts().calls,before);
 f.doc.hidden=false;f.l.visibilitychange();f.elapse(40);
 assert(f.counts().calls>before);
 assert.equal(p.current().playing,true);
 await p.dispose();
 assert.equal(f.l.visibilitychange,undefined);
});
