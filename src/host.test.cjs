'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const policy = require('./policy.cjs');
const storage = require('./storage.cjs');
const { installLinuxPlatformShim } = require('./platform-shim.cjs');
const { installGamepadInput } = require('./gamepad-input.cjs');

test('network policy rejects lookalike domains, credentials, cleartext and non-default ports', () => {
  assert.equal(policy.navigation(policy.ENTRY), true);
  assert.equal(policy.resource('wss://service.dssott.com/socket'), true);
  for (const value of ['https://bamgrid.com.evil.example/', 'https://u:secret@bamgrid.com/', 'https://bamgrid.com:8443/', 'http://bamgrid.com/', 'file:///tmp/private', 'javascript:alert(1)']) assert.equal(policy.resource(value), false);
});
test('blob resources retain their approved origin; data cannot navigate the app', () => {
  assert.equal(policy.resource('blob:https://cd-dmgz.bamgrid.com/item'), true);
  assert.equal(policy.resource('blob:https://evil.example/item'), false);
  assert.equal(policy.navigation('data:text/html,test'), false);
});
test('Deck-sized viewport letterboxes 16:9 without cropping or claiming physical screen size', () => {
  assert.deepEqual(policy.logicalViewport(1280, 800), { bounds: { x: 0, y: 40, width: 1280, height: 720 }, zoom: 1 });
  assert.deepEqual(policy.logicalViewport(640, 360), { bounds: { x: 0, y: 0, width: 640, height: 360 }, zoom: 0.5 });
  for (const value of [0, -1, NaN, Infinity, 40000]) assert.throws(() => policy.logicalViewport(value, 720), /VIEWPORT_INVALID/);
});
test('generated preload contains self-contained own installers and escaped metadata', () => {
  const template = fs.readFileSync(path.join(__dirname, 'preload.cjs'), 'utf8');
  const result = policy.preload(template, installLinuxPlatformShim, installGamepadInput, { label: '</script>' });
  assert.doesNotMatch(result, /\/\*__\w+__\*\/null|<\/script>/);
  assert.match(result, /executeInMainWorld/);
  assert.throws(() => policy.preload('bad template', installLinuxPlatformShim, installGamepadInput, {}), /PRELOAD_INVALID/);
});
test('configuration respects absolute XDG paths and rejects relative overrides', () => {
  assert.equal(storage.location({}, '/example/home'), '/example/home/.config/disneyplus-tv-linux');
  assert.equal(storage.location({ XDG_CONFIG_HOME: '/example/config' }), '/example/config/disneyplus-tv-linux');
  assert.throws(() => storage.location({ XDG_CONFIG_HOME: 'relative' }), /CONFIG_PATH_INVALID/);
});
test('installation identity persists privately and refuses symlinked identity files', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'disney-tv-test-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const directory = storage.privateDirectory(path.join(root, 'state'));
  const first = storage.identity(directory); assert.equal(storage.identity(directory), first);
  assert.equal(fs.statSync(directory).mode & 0o777, 0o700);
  const file = path.join(directory, 'installation.json'); assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  fs.renameSync(file, file + '.original'); fs.symlinkSync(file + '.original', file);
  assert.throws(() => storage.identity(directory), /INSTALLATION_ID_INVALID/);
});
test('platform shim reports Linux/logical resolution and refuses unsupported DRM services', () => {
  const pending = [], window = { screen: { width: 1280, height: 720 }, setTimeout(fn) { pending.push(fn); return pending.length; }, clearTimeout() {} };
  const context = vm.createContext({ window });
  vm.runInContext(`(${installLinuxPlatformShim.toString()})({ deviceId:'00000000-0000-4000-8000-000000000001', viewportIsLogical:true })`, context);
  let response; const bridge = new window.PalmServiceBridge(); bridge.onservicecallback = value => { response = JSON.parse(value); };
  bridge.call('luna://com.webos.service.tv.systemproperty/getSystemInfo', JSON.stringify({ keys: ['deviceResolution', 'UHD', 'boardType'] }));
  while (pending.length) pending.shift()();
  assert.equal(response.deviceResolution, '1280x720'); assert.equal(response.UHD, false); assert.equal(response.boardType, 'Linux');
  bridge.call('luna://com.webos.service.drm/getDrmInfo', '{}'); while (pending.length) pending.shift()();
  assert.equal(response.returnValue, false); assert.equal(response.errorCode, -32601);
  assert.equal(window.PalmSystem.identifier, 'org.steamdeckconsoleapps.disneyplus-tv-linux');
});
test('controller held A must release before Enter; synthetic input is paired with keyup', () => {
  const events = [], frames = new Map(), listeners = new Map(); let nextFrame = 0;
  const pad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
  const document = { visibilityState: 'visible', hidden: false, hasFocus: () => true,
    dispatchEvent(event) { events.push(event); }, addEventListener() {}, removeEventListener() {} };
  const window = { document, navigator: { getGamepads: () => [pad] },
    requestAnimationFrame(fn) { const id = ++nextFrame; frames.set(id, fn); return id; }, cancelAnimationFrame(id) { frames.delete(id); },
    addEventListener(name, fn) { listeners.set(name, fn); }, removeEventListener(name) { listeners.delete(name); },
    KeyboardEvent: class { constructor(type, options) { this.type = type; Object.assign(this, options); } } };
  const tick = time => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn(time)); };
  pad.buttons[0].pressed = true;
  vm.runInContext(`(${installGamepadInput.toString()})()`, vm.createContext({ window }));
  tick(0); tick(16); assert.equal(events.length, 0);
  pad.buttons[0].pressed = false; tick(32); pad.buttons[0].pressed = true; tick(48);
  assert.equal(events.length, 1); assert.equal(events[0].type, 'keydown'); assert.equal(events[0].keyCode, 13);
  pad.buttons[0].pressed = false; tick(64); assert.equal(events[1].type, 'keyup');
  window.__disneyTvGamepadInput.dispose(); assert.equal(frames.size, 0);
});
test('resource check does not read accounts or require Electron', () => {
  const result = require('./main.cjs').check(); assert.equal(result.status, 'resources-ready');
  assert.equal(result.accountRead, false); assert.equal(result.networkRequested, false); assert.equal(result.protectedPlaybackVerified, false);
});
