'use strict';
const LOGICAL_WIDTH=1280,LOGICAL_HEIGHT=720;
function logicalViewport(width,height){
 if(![width,height].every(value=>Number.isFinite(value)&&value>=1&&value<=32768))throw new Error('VIEWPORT_INVALID');
 const scale=Math.min(width/LOGICAL_WIDTH,height/LOGICAL_HEIGHT);
 const w=Math.max(1,Math.floor(LOGICAL_WIDTH*scale)),h=Math.max(1,Math.floor(LOGICAL_HEIGHT*scale));
 return{bounds:{x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),width:w,height:h},zoom:Math.min(w/LOGICAL_WIDTH,h/LOGICAL_HEIGHT)};
}
function shortcutAction(input){
 if(!input||input.type!=='keyDown'||input.isAutoRepeat)return null;
 if(input.key==='F11')return'fullscreen-toggle';
 if(input.key==='F5')return'reload';
 if((input.control||input.meta)&&['+','-','=','0'].includes(input.key))return'reset-layout';
 return null;
}
function installWindowLayout(window,view,options={}){
 const remote=view.webContents,host=window.webContents;
 const later=options.setTimeout||setTimeout,cancel=options.clearTimeout||clearTimeout;
 let timer=null,disposed=false,applying=false;
 const subscriptions=[];
 const live=()=>!disposed&&!window.isDestroyed()&&!remote.isDestroyed();
 function on(target,name,fn){target.on(name,fn);subscriptions.push([target,name,fn]);}
 function layout(){
  if(!live()||applying)return null;applying=true;
  try{
   const[width,height]=window.getContentSize(),viewport=logicalViewport(width,height);
   view.setBounds(viewport.bounds);remote.setZoomFactor(viewport.zoom);
   const state={contentWidth:width,contentHeight:height,bounds:viewport.bounds,zoom:viewport.zoom,fullscreen:window.isFullScreen(),maximized:window.isMaximized()};
   if(typeof options.onLayout==='function')options.onLayout(state);
   return state;
  }finally{applying=false;}
 }
 function resized(){
  if(!live())return;layout();if(timer!==null)cancel(timer);
  timer=later(()=>{timer=null;if(live())layout();},180);
 }
 function shortcut(event,input){
  const action=shortcutAction(input);if(!action||!live())return;
  event.preventDefault();
  if(action==='fullscreen-toggle')window.setFullScreen(!window.isFullScreen());
  else if(action==='reload')remote.reload();
  else resized();
  if(typeof options.onShortcut==='function')options.onShortcut(action);
 }
 function didLoad(){
  if(!live())return;
  if(typeof remote.setVisualZoomLevelLimits==='function')Promise.resolve(remote.setVisualZoomLevelLimits(1,1)).catch(()=>{});
  resized();remote.focus();
 }
 function dispose(){
  if(disposed)return;disposed=true;if(timer!==null){cancel(timer);timer=null;}
  for(const[target,name,fn]of subscriptions)target.removeListener(name,fn);
 }
 for(const name of['resize','maximize','unmaximize','restore','enter-full-screen','leave-full-screen'])on(window,name,resized);
 for(const contents of[host,remote])on(contents,'before-input-event',shortcut);
 on(remote,'did-finish-load',didLoad);on(remote,'zoom-changed',resized);on(window,'closed',dispose);
 return Object.freeze({layout,resized,dispose});
}
module.exports={logicalViewport,shortcutAction,installWindowLayout};
