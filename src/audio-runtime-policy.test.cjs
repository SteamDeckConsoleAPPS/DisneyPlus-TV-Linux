'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const vm=require('node:vm');
const {EXPECTED,AUDIO_CODES,evaluateAudioRuntime,sanitizeAudioStatus}=require('./audio-runtime-policy.cjs');
const {installAudioCompat}=require('./audio-compat.cjs');
function candidate(){
  const bytes=fs.readFileSync(path.join(__dirname,'audio-decoder-measurement.json'));
  return {platform:'linux',electron:EXPECTED.electron,chromium:EXPECTED.chromium,runtimeTag:EXPECTED.runtimeTag,
    libffmpegSha256:EXPECTED.libffmpegSha256,proofSha256:crypto.createHash('sha256').update(bytes).digest('hex'),
    proof:JSON.parse(bytes.toString('utf8')),marker:JSON.parse(fs.readFileSync(path.join(__dirname,'audio-runtime-proof.json'),'utf8'))};
}
test('only enables the exact measured Linux runtime with retained successful AAC/failed EAC3 playback proof',()=>{
  assert.deepEqual(evaluateAudioRuntime(candidate()),{enabled:true,code:'AUDIO_GATE_MEASURED_RUNTIME'});
});
test('a different platform, runtime, decoder or measurement identity disables compatibility',()=>{
  for(const [key,value] of [['platform','darwin'],['electron','44.10.2'],['chromium','153.0.0.0'],['runtimeTag','44.10.1'],['libffmpegSha256','0'.repeat(64)],['proofSha256','0'.repeat(64)]]){
    assert.equal(evaluateAudioRuntime({...candidate(),[key]:value}).enabled,false,key);
  }
});
test('advertised capabilities without the actual decoder result never enable the policy',()=>{
  for(const mutate of [
    c=>{c.proof.fixtures[0].final.audioDecodedBytes=0;},
    c=>{c.proof.fixtures[0].final.ended=false;},
    c=>{c.proof.fixtures[1].reason='NETWORK';},
    c=>{c.proof.fixtures[1].final.errorCode=0;},
    c=>{c.marker.EAC3ActualPlayback=true;},
    c=>{c.proof.accountRead=true;},
    c=>{delete c.proof.fixtures;},
  ]){const c=candidate();mutate(c);assert.equal(evaluateAudioRuntime(c).enabled,false);}
});
test('audio telemetry accepts only fixed codes and rejects bodies or added account details',()=>{
  for(const code of AUDIO_CODES)assert.equal(sanitizeAudioStatus(code),code);
  for(const value of [null,{},[],{code:'AUDIO_COMPAT_APPLIED'},'AUDIO_COMPAT_APPLIED token','AUDIO_COMPAT_UNKNOWN',3])assert.equal(sanitizeAudioStatus(value),null);
});
