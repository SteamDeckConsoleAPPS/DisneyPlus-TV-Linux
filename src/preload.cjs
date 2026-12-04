'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const platform = /*__PLATFORM__*/null;
const gamepad = /*__GAMEPAD__*/null;
const metadata = /*__METADATA__*/null;
const audio = /*__AUDIO__*/null;
const audioOptions = /*__AUDIO_OPTIONS__*/null;

const audioCodes = new Set(['AUDIO_COMPAT_DISABLED','AUDIO_COMPAT_ARMED','AUDIO_COMPAT_HOOKED','AUDIO_COMPAT_APPLIED','AUDIO_COMPAT_HOOK_LOCKED','AUDIO_COMPAT_HOOK_FAILED','AUDIO_COMPAT_NAMESPACE_LOCKED','AUDIO_COMPAT_ALREADY_INSTALLED']);
window.addEventListener('__dptvAudioCompat', event => { if (audioCodes.has(event.detail)) ipcRenderer.send('disney:audio-status', event.detail); });

contextBridge.executeInMainWorld({ func: platform, args: [metadata] });
contextBridge.executeInMainWorld({ func: gamepad });
contextBridge.executeInMainWorld({ func: audio, args: [audioOptions] });
