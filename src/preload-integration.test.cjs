'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { preload } = require('./policy.cjs');
const { installLinuxPlatformShim } = require('./platform-shim.cjs');
const { installGamepadInput } = require('./gamepad-input.cjs');
const { installAudioCompat } = require('./audio-compat.cjs');
test('generated preload installs the measured AAC path and admits only fixed diagnostic codes', () => {
  const listeners = new Map(), sent = [];
  const window = { setTimeout, clearTimeout, screen: { width:1280, height:720 },
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(fn); },
    dispatchEvent(event) { for (const fn of listeners.get(event.type) || []) fn(event); } };
  const source = preload(fs.readFileSync(path.join(__dirname, 'preload.cjs'), 'utf8'), installLinuxPlatformShim, installGamepadInput,
    { deviceId:'00000000-0000-4000-8000-000000000001', viewportIsLogical:true }, installAudioCompat,
    { mode:'linux-aac-compat', hostPlatform:'linux', measuredAacSupported:true, measuredEac3Unsupported:true });
  const context = vm.createContext({ window, setTimeout, clearTimeout, CustomEvent: class { constructor(type, options) { this.type=type; this.detail=options.detail; } },
    require(name) { assert.equal(name, 'electron'); return { contextBridge:{ executeInMainWorld({func,args=[]}) { return func(...args); } }, ipcRenderer:{ send(...args) { sent.push(args); } } }; } });
  vm.runInContext(source, context);
  assert.deepEqual(sent, [['disney:audio-status','AUDIO_COMPAT_ARMED']]);
  const before = sent.length;
  for (const detail of ['AUDIO_COMPAT_APPLIED private', {code:'AUDIO_COMPAT_APPLIED',token:'sentinel'},'UNKNOWN']) window.dispatchEvent({type:'__dptvAudioCompat',detail});
  assert.equal(sent.length,before);
  window.dispatchEvent({type:'__dptvAudioCompat',detail:'AUDIO_COMPAT_APPLIED'});
  assert.deepEqual(sent.at(-1),['disney:audio-status','AUDIO_COMPAT_APPLIED']);
});
