'use strict';

const EXPECTED = Object.freeze({
  electron: '44.10.1',
  chromium: '152.0.7977.169',
  runtimeTag: '44.10.1+wvcus',
  libffmpegSha256: '646ce0836e5b1ac27c4bbf91d2e984856a538d814978696616461edb0f90876e',
  proofSha256: '4aaa3fe00ea544282930dce875d53feb6926c88021da0240b31f3a5c86b18ee4',
});
const AUDIO_CODES = Object.freeze([
  'AUDIO_COMPAT_DISABLED', 'AUDIO_COMPAT_ARMED', 'AUDIO_COMPAT_HOOKED',
  'AUDIO_COMPAT_APPLIED', 'AUDIO_COMPAT_HOOK_LOCKED', 'AUDIO_COMPAT_HOOK_FAILED',
  'AUDIO_COMPAT_NAMESPACE_LOCKED', 'AUDIO_COMPAT_ALREADY_INSTALLED',
]);
const codes = new Set(AUDIO_CODES);
function sanitizeAudioStatus(value) {
  return typeof value === 'string' && codes.has(value) ? value : null;
}
function evaluateAudioRuntime(value) {
  const disabled = code => ({ enabled: false, code });
  if (!value || value.platform !== 'linux') return disabled('AUDIO_GATE_PLATFORM_MISMATCH');
  if (value.electron !== EXPECTED.electron || value.chromium !== EXPECTED.chromium || value.runtimeTag !== EXPECTED.runtimeTag) {
    return disabled('AUDIO_GATE_RUNTIME_MISMATCH');
  }
  if (value.libffmpegSha256 !== EXPECTED.libffmpegSha256) return disabled('AUDIO_GATE_DECODER_MISMATCH');
  const marker = value.marker;
  if (value.proofSha256 !== EXPECTED.proofSha256 || !marker || marker.proofSha256 !== EXPECTED.proofSha256 ||
      marker.libffmpegSha256 !== EXPECTED.libffmpegSha256 || marker.runtime?.electron !== EXPECTED.electron ||
      marker.runtime?.chromium !== EXPECTED.chromium || marker.AACActualPlayback !== true || marker.EAC3ActualPlayback !== false) {
    return disabled('AUDIO_GATE_PROOF_MISMATCH');
  }
  const proof = value.proof;
  if (!proof || proof.schemaVersion !== 1 || proof.code !== 'LOCAL_AUDIO_PROBE_COMPLETE' ||
      proof.runtime?.electron !== EXPECTED.electron || proof.runtime?.chromium !== EXPECTED.chromium ||
      proof.accountRead !== false || proof.cdmInitialized !== false || !Array.isArray(proof.fixtures)) {
    return disabled('AUDIO_GATE_PROOF_MISMATCH');
  }
  const aac = proof.fixtures.find(item => item?.codec === 'AAC');
  const eac3 = proof.fixtures.find(item => item?.codec === 'EAC3');
  if (aac?.outcome !== 'ENDED' || aac.final?.ended !== true || !(aac.final.currentTime > 0) ||
      !(aac.final.audioDecodedBytes > 0) || aac.final.errorCode !== 0 || eac3?.outcome !== 'ERROR' ||
      eac3.reason !== 'UNSUPPORTED_CODEC' || eac3.final?.errorCode !== 4 || eac3.final.currentTime !== 0 ||
      eac3.final.audioDecodedBytes !== 0) return disabled('AUDIO_GATE_PROOF_MISMATCH');
  return { enabled: true, code: 'AUDIO_GATE_MEASURED_RUNTIME' };
}

module.exports = { EXPECTED, AUDIO_CODES, sanitizeAudioStatus, evaluateAudioRuntime };
