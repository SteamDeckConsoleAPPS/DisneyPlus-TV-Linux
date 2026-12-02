'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const policy = require('./policy.cjs');
const storage = require('./storage.cjs');
const { installLinuxPlatformShim } = require('./platform-shim.cjs');
const { installGamepadInput } = require('./gamepad-input.cjs');
const VERSION = '0.1.0-preview.1';
const REQUIRED = ['main.cjs', 'policy.cjs', 'storage.cjs', 'preload.cjs', 'platform-shim.cjs', 'gamepad-input.cjs', 'window.html'];
function check() {
  const missing = REQUIRED.filter(name => !fs.existsSync(path.join(__dirname, name)));
  return { status: missing.length ? 'resources-missing' : 'resources-ready', version: VERSION, missing,
    accountRead: false, networkRequested: false, protectedPlaybackVerified: false };
}
async function launch() {
  process.umask(0o077);
  const { app, BrowserWindow, WebContentsView, session } = require('electron');
  app.enableSandbox();
  app.setName('DisneyPlus TV for Linux');
  const directory = storage.privateDirectory(storage.location());
  app.setPath('userData', storage.privateDirectory(path.join(directory, 'chromium')));
  app.setPath('crashDumps', storage.privateDirectory(path.join(directory, 'crash-dumps')));
  app.commandLine.appendSwitch('disable-logging');
  app.commandLine.appendSwitch('log-level', '3');
  app.commandLine.appendSwitch('disable-crash-reporter');
  const metadata = { deviceId: storage.identity(directory), deviceName: 'Linux PC', kernelVersion: os.release(),
    runtimeVersion: `Electron ${process.versions.electron}; Chromium ${process.versions.chrome}`,
    hostVersion: VERSION, screenWidth: 1280, screenHeight: 720, viewportIsLogical: true };
  const preload = path.join(directory, 'preload.cjs');
  storage.writePrivate(preload, policy.preload(fs.readFileSync(path.join(__dirname, 'preload.cjs'), 'utf8'), installLinuxPlatformShim, installGamepadInput, metadata));
  await app.whenReady();
  const remoteSession = session.fromPartition('persist:disney-tv');
  remoteSession.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !policy.resource(details.url) }));
  remoteSession.on('will-download', event => event.preventDefault());
  remoteSession.setPermissionCheckHandler((_contents, permission, origin) =>
    ['mediaKeySystem', 'fullscreen'].includes(permission) && policy.trustedOrigin(origin));
  remoteSession.setPermissionRequestHandler((contents, permission, callback) =>
    callback(['mediaKeySystem', 'fullscreen'].includes(permission) && policy.trustedOrigin(contents.getURL())));
  const window = new BrowserWindow({ width: 1280, height: 720, useContentSize: true,
    minWidth: 640, minHeight: 360, fullscreen: process.argv.includes('--fullscreen'),
    title: 'Disney+ TV for Linux', backgroundColor: '#000000', autoHideMenuBar: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false, devTools: false } });
  window.setMenu(null);
  const view = new WebContentsView({ webPreferences: { preload, session: remoteSession, sandbox: true,
    contextIsolation: true, nodeIntegration: false, webSecurity: true, allowRunningInsecureContent: false,
    webviewTag: false, devTools: false, navigateOnDragDrop: false, autoplayPolicy: 'user-gesture-required' } });
  window.contentView.addChildView(view);
  function layout() {
    if (window.isDestroyed() || view.webContents.isDestroyed()) return;
    const [width, height] = window.getContentSize(), viewport = policy.logicalViewport(width, height);
    view.setBounds(viewport.bounds); view.webContents.setZoomFactor(viewport.zoom);
  }
  function shortcut(event, input) {
    if (input.type === 'keyDown' && input.key === 'F11') { event.preventDefault(); window.setFullScreen(!window.isFullScreen()); }
  }
  for (const contents of [window.webContents, view.webContents]) {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-attach-webview', event => event.preventDefault());
    contents.on('before-input-event', shortcut);
    contents.on('console-message', event => event.preventDefault());
    contents.on('page-title-updated', event => event.preventDefault());
  }
  window.webContents.on('will-navigate', event => event.preventDefault());
  for (const name of ['will-navigate', 'will-redirect']) view.webContents.on(name, (event, url) => { if (!policy.navigation(url)) event.preventDefault(); });
  view.webContents.on('did-fail-load', (_event, code, _text, _url, isMainFrame) => {
    if (isMainFrame && code !== -3 && !window.isDestroyed()) window.setTitle('Disney+ TV for Linux — Load failed');
  });
  view.webContents.on('render-process-gone', () => { if (!window.isDestroyed()) window.setTitle('Disney+ TV for Linux — Renderer stopped'); });
  window.on('resize', layout);
  window.on('closed', () => { if (!view.webContents.isDestroyed()) view.webContents.close(); app.quit(); });
  app.on('window-all-closed', () => app.quit());
  await window.loadFile(path.join(__dirname, 'window.html'));
  layout();
  await view.webContents.loadURL(policy.ENTRY);
  layout(); view.webContents.focus();
}
module.exports = { check };
if (require.main === module || process.type === 'browser') {
  if (process.argv.includes('--check')) {
    const result = check(); process.stdout.write(JSON.stringify(result) + '\n');
    if (process.type === 'browser') require('electron').app.exit(result.missing.length ? 1 : 0);
    else process.exitCode = result.missing.length ? 1 : 0;
  } else launch().catch(() => {
    process.stderr.write('DISNEY_TV_START_FAILED\n');
    if (process.type === 'browser') require('electron').app.exit(1); else process.exitCode = 1;
  });
}
