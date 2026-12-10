const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./controls.js');
test('default keyboard shortcuts and alternates remain available',()=>{
 const keys=C.fresh();
 for(const [code,action] of [['ArrowUp','up'],['KeyW','up'],['KeyJ','pass'],['KeyK','shot'],['ShiftLeft','run'],['Space','switch'],['Escape','pause']])assert.equal(C.owner(keys,code),action);
});
test('remap input and restore on reload without modifying defaults',()=>{
 let keys=C.set(C.fresh(),'up','KeyN').map;
 keys=C.set(keys,'shot','KeyW').map;
 keys=C.set(keys,'pause','KeyP').map;
 keys=C.load(JSON.stringify(keys));
 assert.equal(C.owner(keys,'KeyN'),'up');
 assert.equal(C.owner(keys,'KeyW'),'shot');
 assert.equal(C.owner(keys,'KeyP'),'pause');
 assert.equal(C.owner(keys,'KeyK'),undefined);
 assert.equal(C.owner(keys,'Escape'),undefined);
 assert.equal(C.owner(C.fresh(),'Escape'),'pause');
});
test('disallow duplicate and browser-navigation bindings, recover corrupt saves',()=>{
 assert.match(C.set(C.fresh(),'pass','Space').error,/Смена игрока/);
 assert.ok(C.set(C.fresh(),'pass','Tab').error);
 assert.deepEqual(C.load('invalid-json'),C.fresh());
 assert.deepEqual(C.load(JSON.stringify({pass:['Space']})),C.fresh());
});

test('pre-update remaps keep their key even if a new action uses it by default',()=>{
 const keys=C.load(JSON.stringify({up:['KeyI'],pass:['KeyU']}));
 assert.equal(C.owner(keys,'KeyI'),'up');assert.equal(C.owner(keys,'KeyU'),'pass');
 assert.notEqual(keys.through[0],'KeyI');assert.notEqual(keys.slide[0],'KeyU');
 assert.equal(C.owner(C.fresh(),'KeyO'),'cross');
});
