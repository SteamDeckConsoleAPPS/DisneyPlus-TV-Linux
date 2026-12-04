'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const SPEC = require('./runtime.json');
const ROOT = path.resolve(__dirname, '..');
function digest(file) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r'), buffer = Buffer.allocUnsafe(65536);
  try { let n; while ((n = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) hash.update(buffer.subarray(0, n)); }
  finally { fs.closeSync(fd); }
  return hash.digest('hex');
}
function verifyRuntime(executable, spec = SPEC) {
  try {
    return process.platform === spec.platform && process.arch === spec.arch &&
      path.isAbsolute(executable) && fs.readFileSync(path.join(path.dirname(executable), 'version'), 'utf8').trim() === spec.version &&
      digest(executable) === spec.executableSha256 && digest(path.join(path.dirname(executable), 'libffmpeg.so')) === spec.ffmpegSha256;
  } catch { return false; }
}
function childEnvironment(source) {
  const env = {};
  for (const key of ['PATH','HOME','LANG','LC_ALL','TZ','DISPLAY','XAUTHORITY','WAYLAND_DISPLAY','XDG_RUNTIME_DIR',
    'DBUS_SESSION_BUS_ADDRESS','PULSE_SERVER','PIPEWIRE_REMOTE','XDG_SESSION_TYPE','XDG_CURRENT_DESKTOP','XDG_CONFIG_HOME',
    'SteamGamepadUI','GAMESCOPE_WAYLAND_DISPLAY']) if (typeof source[key] === 'string') env[key] = source[key];
  // Use only an administrator-owned setuid sandbox helper when one is selected.
  if (source.CHROME_DEVEL_SANDBOX) {
    const file = source.CHROME_DEVEL_SANDBOX, stat = fs.lstatSync(file);
    if (!path.isAbsolute(file) || !stat.isFile() || stat.isSymbolicLink() || stat.uid !== 0 || (stat.mode & 0o7777) !== 0o4755)
      throw new Error('DISNEY_SANDBOX_HELPER_INVALID');
    env.CHROME_DEVEL_SANDBOX = file;
  }
  return env;
}
async function main(args = process.argv.slice(2)) {
  process.umask(0o077);
  if (args.some(arg => !['--fullscreen', '--check'].includes(arg))) throw new Error('DISNEY_ARGUMENT_INVALID');
  let executable = process.env.DISNEY_ELECTRON_PATH;
  if (!executable) { try { executable = require('electron'); } catch { throw new Error('DISNEY_RUNTIME_MISSING'); } }
  if (!verifyRuntime(executable)) throw new Error('DISNEY_RUNTIME_IDENTITY_INVALID');
  const env = childEnvironment(process.env);
  const backend = env.DISPLAY ? 'x11' : env.WAYLAND_DISPLAY && env.XDG_RUNTIME_DIR ? 'wayland' : null;
  if (!backend && !args.includes('--check')) throw new Error('DISNEY_DISPLAY_UNAVAILABLE');
  if (!args.includes('--fullscreen') && (env.SteamGamepadUI === '1' || env.GAMESCOPE_WAYLAND_DISPLAY)) args = [...args, '--fullscreen'];
  let child, stopping = false, attempts = 0;
  const stop = signal => { stopping = true; if (child) child.kill(signal); };
  const interrupt = () => stop('SIGINT'), terminate = () => stop('SIGTERM');
  process.on('SIGINT', interrupt); process.on('SIGTERM', terminate);
  try {
    while (attempts++ < 2) {
      const code = await new Promise(resolve => {
        child = spawn(executable, [ROOT, ...(backend ? [`--ozone-platform=${backend}`] : []), ...args], { env, stdio: 'inherit' });
        child.once('error', () => resolve(78));
        child.once('exit', (value, signal) => resolve(signal ? 1 : Number.isInteger(value) ? value : 1));
      });
      if (code !== 75 || stopping || attempts >= 2) return code;
    }
    return 75;
  } finally { process.off('SIGINT', interrupt); process.off('SIGTERM', terminate); }
}
module.exports = { verifyRuntime, childEnvironment, main };
if (require.main === module) main().then(code => { process.exitCode = code; }).catch(error => {
  const allowed = new Set(['DISNEY_ARGUMENT_INVALID','DISNEY_SANDBOX_HELPER_INVALID','DISNEY_RUNTIME_MISSING','DISNEY_RUNTIME_IDENTITY_INVALID','DISNEY_DISPLAY_UNAVAILABLE']);
  process.stderr.write((allowed.has(error?.message) ? error.message : 'DISNEY_START_FAILED') + '\n'); process.exitCode = 78;
});
