'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { installAudioCompat } = require('./audio-compat.cjs');
const enabled = { mode: 'linux-aac-compat', hostPlatform: 'linux', measuredAacSupported: true, measuredEac3Unsupported: true };

function harness(initial, metadata = enabled) {
  const events = [];
  const window = initial || {};
  const context = vm.createContext({ window, CustomEvent: class { constructor(type, data) { this.type = type; this.detail = data.detail; } } });
  window.dispatchEvent = event => events.push(event.detail);
  const install = vm.runInContext(`(${installAudioCompat.toString()})`, context);
  return { window, events, install, status: install(metadata) };
}
function service(fn) {
  class PlaybackService {
    createPlaybackSession(params, ...args) { return fn.call(this, params, ...args); }
  }
  return { PlaybackService };
}
function frozen(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(frozen); Object.freeze(value); }
  return value;
}
const plain = value => JSON.parse(JSON.stringify(value));

test('requires explicit Linux mode and both real decoder measurements', () => {
  for (const metadata of [{}, { ...enabled, hostPlatform: 'darwin' }, { ...enabled, measuredAacSupported: false }, { ...enabled, measuredEac3Unsupported: false }]) {
    const h = harness(undefined, metadata);
    assert.equal(h.status, 'AUDIO_COMPAT_DISABLED');
    assert.equal(Object.getOwnPropertyDescriptor(h.window, 'playback-service'), undefined);
  }
});

test('arms before actual UMD assignment and restricts only audio selection', () => {
  let got, receiver, extra;
  const result = Promise.resolve('native-result');
  const ns = service(function (params, ...args) { got = params; receiver = this; extra = args; return result; });
  const h = harness();
  assert.equal(h.status, 'AUDIO_COMPAT_ARMED');
  h.window['playback-service'] = ns;
  const instance = new ns.PlaybackService();
  const video = frozen({ formatPriorityList: ['AVC_SDR'], maxHeight: 1080 });
  const params = frozen({ mediaPreferences: { audio: { language: 'el', preferDialogueEnhancement: false }, video }, playbackParameters: { schema: 'original' }, untouched: 7 });
  assert.equal(instance.createPlaybackSession(params, 'extra', 42), result);
  assert.equal(receiver, instance);
  assert.deepEqual(extra, ['extra', 42]);
  assert.deepEqual(plain(got.mediaPreferences.audio), { language: 'el', preferDialogueEnhancement: false, formatPriorityList: ['AAC_STEREO'] });
  assert.equal(got.mediaPreferences.video, video);
  assert.equal(got.playbackParameters, params.playbackParameters);
  assert.equal(got.untouched, 7);
  assert.equal(params.mediaPreferences.audio.formatPriorityList, undefined);
  assert.ok(h.events.includes('AUDIO_COMPAT_APPLIED'));
});

test('preserves PCS and caller constraints, other namespaces and frozen input', () => {
  let got;
  const ns = service(params => { got = params; });
  const h = harness({ 'playback-service': ns });
  const instance = new ns.PlaybackService();
  instance.configurationManager = frozen({ hiveDmpConfig: { session: { vod: { playlistFiltering: { blockAudioFormats: ['EXISTING_PCS', 'EAC3_STEREO'] } } } } });
  const params = frozen({ clientParameters: { keep: true, configOverrides: { ads: { keep: 'ads' }, 'hive-dmp': { engine: { keep: 'engine' }, session: { live: { keep: 'live' }, vod: { keep: 'vod', playlistFiltering: { quality: 'original', blockAudioFormats: ['EXISTING_CALLER', 'EAC3_STEREO'] } } } } } }, mediaPreferences: { timedText: { language: 'el' } } });
  instance.createPlaybackSession(params);
  const c = got.clientParameters.configOverrides;
  assert.equal(c.ads, params.clientParameters.configOverrides.ads);
  assert.equal(c['hive-dmp'].engine, params.clientParameters.configOverrides['hive-dmp'].engine);
  assert.equal(c['hive-dmp'].session.live, params.clientParameters.configOverrides['hive-dmp'].session.live);
  assert.equal(c['hive-dmp'].session.vod.keep, 'vod');
  assert.equal(c['hive-dmp'].session.vod.playlistFiltering.quality, 'original');
  assert.deepEqual(plain(c['hive-dmp'].session.vod.playlistFiltering.blockAudioFormats), ['EXISTING_PCS', 'EAC3_STEREO', 'EXISTING_CALLER', 'EAC3_FIVE_DOT_ONE', 'EAC3_SEVEN_DOT_ONE', 'EAC3_ATMOS', 'DTS_X']);
  assert.equal(got.clientParameters.keep, true);
  assert.equal(params.clientParameters.configOverrides['hive-dmp'].session.vod.playlistFiltering.blockAudioFormats.length, 2);
  assert.equal(h.status, 'AUDIO_COMPAT_HOOKED');
});

test('preserves the native thrown error, rejected promise and this binding', async () => {
  const error = new Error('test sentinel');
  const ns = service(function () { throw error; });
  const h = harness({ 'playback-service': ns });
  const instance = new ns.PlaybackService();
  assert.throws(() => instance.createPlaybackSession({}), value => value === error);
  const rejection = Promise.reject(error);
  const ns2 = service(() => rejection);
  h.window['playback-service'] = ns2;
  assert.equal(new ns2.PlaybackService().createPlaybackSession({}), rejection);
  await assert.rejects(rejection, value => value === error);
});

test('does not alter malformed inputs or calls on a foreign receiver', () => {
  const calls = [];
  const ns = service(function (params) { calls.push({ params, receiver: this }); return params; });
  harness({ 'playback-service': ns });
  const instance = new ns.PlaybackService();
  for (const value of [undefined, null, 2, 'x', []]) assert.equal(instance.createPlaybackSession(value), value);
  const foreign = { original: true };
  const params = { untouched: true };
  assert.equal(ns.PlaybackService.prototype.createPlaybackSession.call(foreign, params), params);
  assert.equal(calls.at(-1).receiver, foreign);
});

test('preserves a zero-argument native call and all trailing argument identities', () => {
  const nativeArgs = [];
  class PlaybackService { createPlaybackSession() { nativeArgs.push(Array.from(arguments)); } }
  const ns = { PlaybackService };
  harness({ 'playback-service': ns });
  const instance = new ns.PlaybackService();
  instance.createPlaybackSession();
  const trailing = {};
  instance.createPlaybackSession({}, undefined, trailing);
  assert.equal(nativeArgs[0].length, 0);
  assert.equal(nativeArgs[1].length, 3);
  assert.equal(nativeArgs[1][1], undefined);
  assert.equal(nativeArgs[1][2], trailing);
});

test('installing twice never wraps twice and namespace reassignment is observed', () => {
  let calls = 0;
  const ns = service(() => ++calls);
  const h = harness({ 'playback-service': ns });
  const method = ns.PlaybackService.prototype.createPlaybackSession;
  assert.equal(h.install(enabled), 'AUDIO_COMPAT_ALREADY_INSTALLED');
  assert.equal(ns.PlaybackService.prototype.createPlaybackSession, method);
  h.window['playback-service'] = ns;
  assert.equal(ns.PlaybackService.prototype.createPlaybackSession, method);
  assert.equal(new ns.PlaybackService().createPlaybackSession({}), 1);
  assert.equal(calls, 1);
});

test('leaves locked native methods and namespace assignment semantics intact', () => {
  const ns = service(params => params);
  const original = ns.PlaybackService.prototype.createPlaybackSession;
  Object.defineProperty(ns.PlaybackService.prototype, 'createPlaybackSession', { value: original, writable: false, configurable: false });
  const initial = {};
  Object.defineProperty(initial, 'playback-service', { value: ns, writable: false, configurable: false });
  const h = harness(initial);
  assert.equal(h.status, 'AUDIO_COMPAT_NAMESPACE_LOCKED');
  assert.equal(ns.PlaybackService.prototype.createPlaybackSession, original);
  assert.equal(Object.getOwnPropertyDescriptor(initial, 'playback-service').writable, false);
});

test('fixed diagnostic callback errors cannot alter the provider result', () => {
  const result = {};
  const ns = service(() => result);
  const seen = [];
  harness({ 'playback-service': ns }, { ...enabled, onStatus(code) { seen.push(code); throw new Error('diagnostic failure'); } });
  assert.equal(new ns.PlaybackService().createPlaybackSession({}), result);
  assert.ok(seen.every(code => /^AUDIO_COMPAT_[A-Z_]+$/.test(code)));
});
