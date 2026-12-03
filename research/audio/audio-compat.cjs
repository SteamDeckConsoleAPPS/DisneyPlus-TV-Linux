'use strict';

// Own host policy for a runtime whose AAC/EAC3 decoder behavior was measured.
// This function is self-contained for contextBridge.executeInMainWorld.
function installAudioCompat(options) {
  const settings = options || {};
  const emit = code => {
    try {
      if (typeof settings.onStatus === 'function') settings.onStatus(code);
      else if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('__dptvAudioCompat', { detail: code }));
      }
    } catch { /* Diagnostics must not change provider control flow. */ }
    return code;
  };
  if (settings.mode !== 'linux-aac-compat' || settings.hostPlatform !== 'linux' ||
      settings.measuredAacSupported !== true || settings.measuredEac3Unsupported !== true) {
    return emit('AUDIO_COMPAT_DISABLED');
  }

  const marker = Symbol.for('DisneyPlusTVLinux.audioCompat.v1');
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const object = value => record(value) ? value : {};
  // Exact provider enums. No AC3 enum occurs in the retained version.
  // DTS_X is excluded by this explicit AAC-only policy, not declared to fail.
  const blocked = ['EAC3_STEREO', 'EAC3_FIVE_DOT_ONE', 'EAC3_SEVEN_DOT_ONE', 'EAC3_ATMOS', 'DTS_X'];

  function restrict(params, receiver) {
    const client = object(params.clientParameters);
    const overrides = object(client.configOverrides);
    const hive = object(overrides['hive-dmp']);
    const session = object(hive.session);
    const vod = object(session.vod);
    const filter = object(vod.playlistFiltering);
    // The provider merges nested objects but REPLACES arrays. Union its
    // current PCS constraints and caller overrides before adding our policy.
    const manager = object(receiver.configurationManager);
    const currentHive = object(manager.hiveDmpConfig);
    const currentSession = object(currentHive.session);
    const currentVod = object(currentSession.vod);
    const currentFilter = object(currentVod.playlistFiltering);
    const baseBlocks = Array.isArray(currentFilter.blockAudioFormats) ? currentFilter.blockAudioFormats : [];
    const callerBlocks = Array.isArray(filter.blockAudioFormats) ? filter.blockAudioFormats : [];
    const blockAudioFormats = Array.from(new Set([...baseBlocks, ...callerBlocks, ...blocked]));
    const preferences = object(params.mediaPreferences);
    const audio = object(preferences.audio);
    return {
      ...params,
      mediaPreferences: { ...preferences, audio: { ...audio, formatPriorityList: ['AAC_STEREO'] } },
      clientParameters: {
        ...client,
        configOverrides: {
          ...overrides,
          'hive-dmp': {
            ...hive,
            session: {
              ...session,
              vod: { ...vod, playlistFiltering: { ...filter, blockAudioFormats } },
            },
          },
        },
      },
    };
  }

  function hook(namespace) {
    if (!namespace || (typeof namespace !== 'object' && typeof namespace !== 'function')) return false;
    const Constructor = namespace.PlaybackService;
    if (typeof Constructor !== 'function' || !Constructor.prototype) return false;
    const prototype = Constructor.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'createPlaybackSession');
    if (!descriptor || typeof descriptor.value !== 'function') return false;
    const original = descriptor.value;
    if (own(original, marker)) return true;
    if (!descriptor.configurable && !descriptor.writable) {
      emit('AUDIO_COMPAT_HOOK_LOCKED');
      return false;
    }
    function createPlaybackSession(params, ...rest) {
      // Invalid receivers/arguments retain the provider's original result/error.
      if (!Object.prototype.isPrototypeOf.call(prototype, this) || !record(params)) {
        return Reflect.apply(original, this, arguments);
      }
      const restricted = restrict(params, this);
      emit('AUDIO_COMPAT_APPLIED');
      return Reflect.apply(original, this, [restricted, ...rest]);
    }
    Object.defineProperty(createPlaybackSession, marker, { value: true });
    try {
      Object.defineProperty(prototype, 'createPlaybackSession', { ...descriptor, value: createPlaybackSession });
    } catch {
      emit('AUDIO_COMPAT_HOOK_FAILED');
      return false;
    }
    emit('AUDIO_COMPAT_HOOKED');
    return true;
  }

  const key = 'playback-service';
  const descriptor = Object.getOwnPropertyDescriptor(window, key);
  if (descriptor && descriptor.get && own(descriptor.get, marker)) {
    return emit('AUDIO_COMPAT_ALREADY_INSTALLED');
  }
  // Preserve pre-existing accessors/read-only semantics. The actual provider
  // uses ordinary UMD assignment to an initially absent global property.
  if (descriptor && (!own(descriptor, 'value') || descriptor.writable === false || !descriptor.configurable)) {
    let existing;
    try { existing = window[key]; } catch { return emit('AUDIO_COMPAT_NAMESPACE_LOCKED'); }
    return emit(hook(existing) ? 'AUDIO_COMPAT_HOOKED' : 'AUDIO_COMPAT_NAMESPACE_LOCKED');
  }
  let value = descriptor ? descriptor.value : undefined;
  const get = function () { return value; };
  Object.defineProperty(get, marker, { value: true });
  Object.defineProperty(window, key, {
    configurable: true,
    enumerable: descriptor ? descriptor.enumerable : true,
    get,
    set(next) { value = next; hook(next); },
  });
  if (hook(value)) return 'AUDIO_COMPAT_HOOKED';
  return emit('AUDIO_COMPAT_ARMED');
}

module.exports = { installAudioCompat };
