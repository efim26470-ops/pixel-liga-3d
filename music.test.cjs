'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const M=require('./music.js');
const fake=()=>{
 let active=null, created=0, handlers={};
 class Audio {
  constructor(){active=this;created++;this.calls=0;this.paused=true;this.events=new Map();}
  addEventListener(k,f){this.events.set(k,f)}
  removeEventListener(k){this.events.delete(k)}
  removeAttribute(k){delete this[k]}
  send(k){this.events.get(k)?.()}
  async play(){this.calls++;this.paused=false;}
  pause(){this.paused=true;}
 }
 const document={hidden:false,addEventListener:(k,f)=>{handlers[k]=f;},removeEventListener:k=>{delete handlers[k];}};
 return{options:{Audio,document},document,handlers,el:()=>active,created:()=>created};
};
test('bilingual playlists use seventeen credited local recordings with playable file payloads',()=>{
 assert.equal(M.lists.length,6);assert.equal(M.credits.length,17);
 const licenseText=fs.readFileSync(path.join(__dirname,'MUSIC-LICENSES.txt'),'utf8');
 for(const t of M.credits){
  assert.match(t.sourceUrl,/^https:\/\/(incompetech\.com|www\.scottbuckley\.com\.au|freemusicarchive\.org)\//);
  assert.equal(t.license,'CC BY 4.0');
  assert.match(t.src,/^\.\/music-[a-z-]+\.mp3$/);
  const bytes=fs.readFileSync(path.join(__dirname,t.src));
  assert(bytes.length>300000&&bytes.length<2400000);
  assert.equal(bytes.subarray(0,3).toString(),'ID3');
  assert(licenseText.includes(t.name)&&licenseText.includes(t.sourceUrl));
 }
});
test('nothing starts until play, track advances, volume is quiet and control works',async()=>{
 const f=fake(),player=M.create(f.options),seen=[];
 player.onChange(s=>seen.push(s.trackId));
 assert.equal(player.current().playing,false);
 assert.equal(player.setList('garage'),true);
 assert.equal(player.setList('wrong'),false);
 assert.equal(f.created(),0);assert.equal(player.current().trackId,'lobby');
 assert.equal(await player.play(),true);
 assert.equal(f.el().src,'./music-lobby.mp3');
 assert(f.el().volume<.4);f.el().send('ended');await Promise.resolve();
 assert.equal(player.current().trackId,'airport-lounge');
 assert.equal(f.el().src,'./music-airport-lounge.mp3');
 assert.equal(player.next().trackId,'local-forecast');await Promise.resolve();
 assert.equal(player.setVolume(5),1);assert.equal(player.setVolume(-1),0);
 assert(seen.includes('airport-lounge'));
 player.pause();assert.equal(f.el().paused,true);
 await player.dispose();assert.equal(player.current().available,false);
});
test('background visibility pauses and resumes only explicitly enabled play',async()=>{
 const f=fake(),p=M.create(f.options);await p.play();
 f.document.hidden=true;f.handlers.visibilitychange();assert.equal(f.el().paused,true);
 const previous=f.el().calls;
 f.document.hidden=false;f.handlers.visibilitychange();await Promise.resolve();
 assert.equal(f.el().calls,previous+1);assert.equal(p.current().playing,true);
 p.pause();
 f.document.hidden=true;f.handlers.visibilitychange();
 f.document.hidden=false;f.handlers.visibilitychange();await Promise.resolve();
 assert.equal(f.el().calls,previous+1);
 await p.dispose();assert.equal(f.handlers.visibilitychange,undefined);
});

test('new saves start with Kickoff but old playlist keys and track orders remain intact',()=>{
 const f=fake(),p=M.create(f.options);
 assert.equal(p.current().listId,'kickoff');assert.equal(p.current().trackId,'nonstop');
 assert.deepEqual(M.lists[0].tracks.map(t=>t.id),['nonstop','brain-dance','zigzag','cloud-dancer']);
 assert.deepEqual(M.lists.find(l=>l.id==='night').tracks.map(t=>t.id),['elementary','dream-culture','life-is','floating-cities']);
 assert.deepEqual(M.lists.find(l=>l.id==='garage').tracks.map(t=>t.id),['lobby','airport-lounge','local-forecast']);
 assert.equal(p.setList('arena'),true);assert.equal(p.current().trackId,'dream-culture');assert.equal(f.created(),0);
});

test('the two new genre playlists rotate distinct tracks and keep the old catalogue available',()=>{
 const f=fake(),p=M.create(f.options);
 const a=M.lists.find(l=>l.id==='synthwave'),b=M.lists.find(l=>l.id==='indie');
 assert.deepEqual(a.tracks.map(t=>t.id),['skyscraper','outrun','night-drive']);
 assert.deepEqual(b.tracks.map(t=>t.id),['fun-indie','i-feel-you','riptide']);
 assert(!a.tracks.some(t=>b.tracks.includes(t)));
 assert.equal(p.setList('synthwave'),true);assert.equal(p.current().track.artist,'JMHBM');
 assert.equal(p.next().trackId,'outrun');
 assert.equal(p.setList('indie'),true);assert.equal(p.current().track.artist,'Music for Creators');
 assert.equal(f.created(),0);assert.equal(p.setList('kickoff'),true);
});
