'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const{logicalViewport,shortcutAction,installWindowLayout}=require('./window-layout.cjs');
function fixture(){
 const window=new EventEmitter(),remote=new EventEmitter(),host=new EventEmitter(),timers=new Map();let next=0;
 Object.assign(window,{webContents:host,size:[1280,720],destroyed:false,full:false,max:false,fullCalls:[],isDestroyed(){return this.destroyed;},getContentSize(){return this.size;},isFullScreen(){return this.full;},isMaximized(){return this.max;},setFullScreen(value){this.full=value;this.fullCalls.push(value);this.emit(value?'enter-full-screen':'leave-full-screen');}});
 Object.assign(remote,{destroyed:false,reloads:0,focusCalls:0,zoomCalls:[],zoomLimits:[],isDestroyed(){return this.destroyed;},setZoomFactor(value){this.zoomCalls.push(value);},reload(){this.reloads++;},focus(){this.focusCalls++;},setVisualZoomLevelLimits(a,b){this.zoomLimits.push([a,b]);return Promise.resolve();}});
 const view={webContents:remote,bounds:[],setBounds(value){this.bounds.push(value);}},states=[],actions=[];
 const controller=installWindowLayout(window,view,{onLayout:x=>states.push(x),onShortcut:x=>actions.push(x),setTimeout(fn){const id=++next;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);}});
 return{window,remote,host,view,states,actions,controller,timers,drain(){const fns=[...timers.values()];timers.clear();for(const fn of fns)fn();},key(contents,key,type='keyDown',extra={}){let prevented=0;contents.emit('before-input-event',{preventDefault(){prevented++;}},{key,type,...extra});return prevented;}};
}
test('logical TV frame scales up at maximize and 4K while preserving fixed logical size',()=>{
 assert.deepEqual(logicalViewport(1280,720),{bounds:{x:0,y:0,width:1280,height:720},zoom:1});
 assert.deepEqual(logicalViewport(1920,1080),{bounds:{x:0,y:0,width:1920,height:1080},zoom:1.5});
 assert.deepEqual(logicalViewport(3840,2160),{bounds:{x:0,y:0,width:3840,height:2160},zoom:3});
 assert.deepEqual(logicalViewport(640,360),{bounds:{x:0,y:0,width:640,height:360},zoom:.5});
});
test('Deck, ultrawide and fractional windows letterbox without crop or a fixed 1:1 UI',()=>{
 assert.deepEqual(logicalViewport(1280,800),{bounds:{x:0,y:40,width:1280,height:720},zoom:1});
 assert.deepEqual(logicalViewport(2560,1080),{bounds:{x:320,y:0,width:1920,height:1080},zoom:1.5});
 for(const[w,h]of[[1919,1079],[1023,767],[1080,1920],[320,180],[1901,1001]]){
  const{bounds:b,zoom}=logicalViewport(w,h);assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=w&&b.y+b.height<=h);assert.ok(Math.min(w-b.width,h-b.height)<=1);assert.ok(Math.abs(b.width/zoom-1280)<2);assert.ok(Math.abs(b.height/zoom-720)<2);
 }
 for(const n of[0,-1,NaN,Infinity,40000])assert.throws(()=>logicalViewport(n,720),/VIEWPORT_INVALID/);
});
test('F11 toggles from focused remote or shell once; keyup/repeat do not retoggle',()=>{
 const f=fixture();assert.equal(f.key(f.remote,'F11'),1);assert.deepEqual(f.window.fullCalls,[true]);assert.equal(f.window.full,true);
 assert.equal(f.key(f.remote,'F11','keyUp'),0);assert.equal(f.key(f.remote,'F11','keyDown',{isAutoRepeat:true}),0);assert.deepEqual(f.window.fullCalls,[true]);
 assert.equal(f.key(f.host,'F11'),1);assert.deepEqual(f.window.fullCalls,[true,false]);assert.equal(f.window.full,false);assert.deepEqual(f.actions,['fullscreen-toggle','fullscreen-toggle']);f.controller.dispose();
});
test('F5 reloads only the authenticated remote view and leaves TV back keys untouched',()=>{
 const f=fixture();assert.equal(f.key(f.host,'F5'),1);assert.equal(f.key(f.remote,'F5'),1);assert.equal(f.remote.reloads,2);assert.equal(f.key(f.remote,'Escape'),0);assert.equal(f.key(f.remote,'Backspace'),0);
 assert.equal(shortcutAction({type:'keyDown',key:'r',control:true}),null);f.controller.dispose();
});
test('resize, maximize and fullscreen completion relayout both immediately and after native transition',()=>{
 const f=fixture();f.controller.layout();f.window.size=[1920,1080];f.window.max=true;f.window.emit('maximize');assert.deepEqual(f.view.bounds.at(-1),{x:0,y:0,width:1920,height:1080});assert.equal(f.remote.zoomCalls.at(-1),1.5);assert.equal(f.states.at(-1).maximized,true);assert.equal(f.timers.size,1);
 f.window.size=[1919,1079];f.window.emit('resize');assert.equal(f.timers.size,1);f.drain();assert.equal(f.timers.size,0);assert.deepEqual(f.view.bounds.at(-1),logicalViewport(1919,1079).bounds);
 f.key(f.remote,'F11');assert.equal(f.states.at(-1).fullscreen,true);f.window.size=[3840,2160];f.drain();assert.equal(f.remote.zoomCalls.at(-1),3);f.controller.dispose();
});
test('load/reload restores scaling, disables visual pinch zoom and focuses remote contents',()=>{
 const f=fixture();f.window.size=[1920,1080];f.remote.emit('did-finish-load');assert.equal(f.remote.zoomCalls.at(-1),1.5);assert.deepEqual(f.remote.zoomLimits,[[1,1]]);assert.equal(f.remote.focusCalls,1);
 f.remote.zoomCalls.push(1);f.remote.emit('zoom-changed');assert.equal(f.remote.zoomCalls.at(-1),1.5);assert.equal(f.key(f.remote,'-','keyDown',{control:true}),1);f.controller.dispose();
});
test('closing or destroyed contents cancel timers and never run stale layout/shortcut handlers',()=>{
 const f=fixture();f.window.emit('resize');assert.equal(f.timers.size,1);const pending=[...f.timers.values()];f.window.destroyed=true;f.window.emit('closed');assert.equal(f.timers.size,0);const count=f.view.bounds.length;for(const fn of pending)assert.doesNotThrow(fn);assert.equal(f.view.bounds.length,count);assert.equal(f.host.listenerCount('before-input-event'),0);assert.equal(f.remote.listenerCount('before-input-event'),0);assert.equal(f.window.listenerCount('resize'),0);f.controller.dispose();
 const g=fixture();g.remote.destroyed=true;assert.doesNotThrow(()=>g.window.emit('resize'));assert.equal(g.key(g.remote,'F11'),0);assert.deepEqual(g.window.fullCalls,[]);g.controller.dispose();
});
