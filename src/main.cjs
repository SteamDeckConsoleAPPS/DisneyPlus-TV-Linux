'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const policy = require('./policy.cjs');
const storage = require('./storage.cjs');
const audioPolicy = require('./audio-runtime-policy.cjs');
const { installLinuxPlatformShim } = require('./platform-shim.cjs');
const { installGamepadInput } = require('./gamepad-input.cjs');
const { installAudioCompat } = require('./audio-compat.cjs');
const { preparePlaybackRuntime } = require('./playback-runtime.cjs');
const { installWindowLayout } = require('./window-layout.cjs');
const VERSION = '0.1.0-preview.2';
const REQUIRED = ['main.cjs', 'policy.cjs', 'storage.cjs', 'preload.cjs', 'platform-shim.cjs', 'gamepad-input.cjs', 'window.html',
  'audio-compat.cjs', 'audio-runtime-policy.cjs', 'audio-runtime-proof.json', 'audio-decoder-measurement.json',
  'playback-runtime.cjs', 'window-layout.cjs'];
function check() {
  const missing = REQUIRED.filter(name => !fs.existsSync(path.join(__dirname, name)));
  return { status: missing.length ? 'resources-missing' : 'resources-ready', version: VERSION, missing,
    accountRead: false, networkRequested: false, protectedPlaybackVerified: false };
}
function evaluateAudioDirectory(runtimeDirectory, versions) {
  try {
    const proofBytes = fs.readFileSync(path.join(__dirname, 'audio-decoder-measurement.json'));
    const decoder = path.join(runtimeDirectory, 'libffmpeg.so');
    const stat = fs.statSync(decoder);
    if (!stat.isFile() || stat.size > 16777216) throw Error('AUDIO_DECODER_INVALID');
    return audioPolicy.evaluateAudioRuntime({ platform: process.platform, electron: versions.electron, chromium: versions.chrome,
      runtimeTag: fs.readFileSync(path.join(runtimeDirectory, 'version'), 'utf8').trim(),
      libffmpegSha256: crypto.createHash('sha256').update(fs.readFileSync(decoder)).digest('hex'),
      proofSha256: crypto.createHash('sha256').update(proofBytes).digest('hex'), proof: JSON.parse(proofBytes),
      marker: JSON.parse(fs.readFileSync(path.join(__dirname, 'audio-runtime-proof.json'), 'utf8')) });
  } catch { return { enabled: false, code: 'AUDIO_GATE_FILES_UNAVAILABLE' }; }
}
async function launch() {
  process.umask(0o077);
  const { app, BrowserWindow, WebContentsView, session, components, ipcMain } = require('electron');
  app.enableSandbox(); app.setName('DisneyPlus TV for Linux');
  const directory = storage.privateDirectory(storage.location());
  app.setPath('userData', storage.privateDirectory(path.join(directory, 'chromium')));
  app.setPath('crashDumps', storage.privateDirectory(path.join(directory, 'crash-dumps')));
  app.commandLine.appendSwitch('disable-logging'); app.commandLine.appendSwitch('log-level', '3');
  app.commandLine.appendSwitch('disable-crash-reporter');
  if (!app.requestSingleInstanceLock()) { app.quit(); return; }
  let window, view, layout;
  const diagnostic = { schemaVersion: 1, runtime: { electron: process.versions.electron, chromium: process.versions.chrome },
    nativePlayback: 'CHECKING', audioCompatibility: 'NOT_CHECKED', counters: {}, sandbox: true,
    contextIsolation: true, nodeIntegration: false };
  let saveTimer;
  function flush() { saveTimer = null; storage.writePrivate(path.join(directory, 'diagnostic.json'), JSON.stringify(diagnostic, null, 2) + '\n'); }
  function count(code) { diagnostic.counters[code] = Math.min(100000, (diagnostic.counters[code] || 0) + 1); if (!saveTimer) saveTimer = setTimeout(flush, 150); }
  app.on('second-instance', () => { if (window && !window.isDestroyed()) { window.show(); window.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => { if (saveTimer) clearTimeout(saveTimer); flush(); });
  await app.whenReady();
  window = new BrowserWindow({ width: 1280, height: 720, useContentSize: true,
    minWidth: 320, minHeight: 180, resizable: true, maximizable: true, fullscreenable: true,
    fullscreen: process.argv.includes('--fullscreen'), title: 'Disney+ TV for Linux', backgroundColor: '#000000', autoHideMenuBar: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false, devTools: false } });
  window.setMenu(null); window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  window.webContents.on('will-attach-webview', event => event.preventDefault());
  window.on('closed', () => { if (layout) layout.dispose(); if (view && !view.webContents.isDestroyed()) view.webContents.close(); });
  await window.loadFile(path.join(__dirname, 'window.html'));
  const ready = await preparePlaybackRuntime({ components, configDir: app.getPath('userData'), runtimeVersion: process.versions.electron,
    onProgress: code => { diagnostic.nativePlayback = code; count('PLAYBACK_STAGE'); } });
  diagnostic.nativePlayback = ready.code; flush();
  if (window.isDestroyed()) return;
  if (ready.status === 'restart-required') { app.exit(75); return; }
  if (ready.status !== 'ready') { process.stderr.write(ready.code + '\n'); app.exit(74); return; }
  const audioGate = evaluateAudioDirectory(path.dirname(process.execPath), process.versions);
  diagnostic.audioCompatibility = audioGate.code; flush();
  const metadata = { deviceId: storage.identity(directory), deviceName: 'Linux PC', kernelVersion: os.release(),
    runtimeVersion: `Electron ${process.versions.electron}; Chromium ${process.versions.chrome}`,
    hostVersion: VERSION, screenWidth: 1280, screenHeight: 720, viewportIsLogical: true };
  const audioOptions = audioGate.enabled ? { mode: 'linux-aac-compat', hostPlatform: 'linux', measuredAacSupported: true, measuredEac3Unsupported: true } : {};
  const preload = path.join(directory, 'preload.cjs');
  storage.writePrivate(preload, policy.preload(fs.readFileSync(path.join(__dirname, 'preload.cjs'), 'utf8'),
    installLinuxPlatformShim, installGamepadInput, metadata, installAudioCompat, audioOptions));
  const remoteSession = session.fromPartition('persist:disney-tv');
  remoteSession.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !policy.resource(details.url) }));
  remoteSession.on('will-download', event => event.preventDefault());
  remoteSession.setPermissionCheckHandler((_contents, permission, origin) =>
    ['mediaKeySystem', 'fullscreen'].includes(permission) && policy.trustedOrigin(origin));
  remoteSession.setPermissionRequestHandler((contents, permission, callback) =>
    callback(['mediaKeySystem', 'fullscreen'].includes(permission) && policy.trustedOrigin(contents.getURL())));
  view = new WebContentsView({ webPreferences: { preload, session: remoteSession, sandbox: true,
    contextIsolation: true, nodeIntegration: false, webSecurity: true, allowRunningInsecureContent: false,
    webviewTag: false, devTools: false, navigateOnDragDrop: false, autoplayPolicy: 'user-gesture-required' } });
  window.contentView.addChildView(view); view.setBackgroundColor('#000000');
  const contents = view.webContents; contents.setAudioMuted(false);
  layout = installWindowLayout(window, view);
  for (const target of [window.webContents, contents]) {
    target.setWindowOpenHandler(() => ({ action: 'deny' }));
    target.on('will-attach-webview', event => event.preventDefault());
    target.on('console-message', event => event.preventDefault());
    target.on('page-title-updated', event => event.preventDefault());
  }
  for (const name of ['will-navigate', 'will-redirect']) contents.on(name, (event, url) => { if (!policy.navigation(url)) event.preventDefault(); });
  contents.on('did-fail-load', (_event, code, _text, _url, isMainFrame) => { if (isMainFrame && code !== -3) count('MAIN_LOAD_FAILED'); });
  contents.on('render-process-gone', () => count('RENDERER_GONE'));
  contents.on('preload-error', () => count('PRELOAD_ERROR'));
  ipcMain.on('disney:audio-status', (event, value) => {
    try { if (contents.isDestroyed() || event.sender !== contents || event.senderFrame !== contents.mainFrame) return;
      const code = audioPolicy.sanitizeAudioStatus(value); if (code) count(code);
    } catch {}
  });
  layout.layout();
  await contents.loadURL(policy.ENTRY);
  if (!window.isDestroyed() && !contents.isDestroyed()) { layout.layout(); contents.focus(); count('FRONTEND_LOADED'); }
}
module.exports = { check, evaluateAudioDirectory };
const electronEntry = process.type === 'browser' && typeof process.versions.electron === 'string';
if (require.main === module || electronEntry) {
  if (process.argv.includes('--check')) {
    const result = check(); process.stdout.write(JSON.stringify(result) + '\n');
    if (electronEntry) require('electron').app.exit(result.missing.length ? 1 : 0); else process.exitCode = result.missing.length ? 1 : 0;
  } else launch().catch(() => {
    process.stderr.write('DISNEY_TV_START_FAILED\n');
    if (electronEntry) require('electron').app.exit(1); else process.exitCode = 1;
  });
}
