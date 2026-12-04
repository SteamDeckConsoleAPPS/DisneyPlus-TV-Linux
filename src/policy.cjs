'use strict';

const ENTRY = 'https://cd-dmgz.bamgrid.com/bbd/lg_tv_webos/index.html';
const DOMAINS = Object.freeze(['bamgrid.com', 'disneyplus.com', 'dssott.com', 'disney-plus.net']);
function trustedOrigin(value) {
  try {
    const url = new URL(value);
    return ['https:', 'wss:'].includes(url.protocol) && !url.username && !url.password && !url.port &&
      DOMAINS.some(domain => url.hostname === domain || url.hostname.endsWith(`.${domain}`));
  } catch { return false; }
}
function resource(value) {
  if (typeof value !== 'string') return false;
  if (value.startsWith('data:')) return true;
  if (value.startsWith('blob:')) return trustedOrigin(value.slice(5));
  return trustedOrigin(value);
}
function navigation(value) {
  try { return new URL(value).protocol === 'https:' && trustedOrigin(value); }
  catch { return false; }
}
function logicalViewport(width, height) {
  if (![width, height].every(value => Number.isFinite(value) && value >= 1 && value <= 32768)) throw new Error('VIEWPORT_INVALID');
  const scale = Math.min(width / 1280, height / 720);
  const w = Math.max(1, Math.floor(1280 * scale)), h = Math.max(1, Math.floor(720 * scale));
  return { bounds: { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), width: w, height: h }, zoom: Math.min(w / 1280, h / 720) };
}
function preload(template, platform, gamepad, metadata, audio = function () {}, audioOptions = {}) {
  if (![platform, gamepad].every(value => typeof value === 'function')) throw new Error('PRELOAD_INVALID');
  if (typeof audio !== 'function') throw new Error('PRELOAD_INVALID');
  for (const token of ['PLATFORM', 'GAMEPAD', 'METADATA', 'AUDIO', 'AUDIO_OPTIONS']) if (!template.includes(`/*__${token}__*/null`)) throw new Error('PRELOAD_INVALID');
  return template.replace('/*__PLATFORM__*/null', platform.toString())
    .replace('/*__GAMEPAD__*/null', gamepad.toString())
    .replace('/*__METADATA__*/null', JSON.stringify(metadata).replace(/</g, '\\u003c'))
    .replace('/*__AUDIO__*/null', audio.toString())
    .replace('/*__AUDIO_OPTIONS__*/null', JSON.stringify(audioOptions).replace(/</g, '\\u003c'));
}
module.exports = { ENTRY, trustedOrigin, resource, navigation, logicalViewport, preload };
