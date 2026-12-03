import test from 'node:test';
import assert from 'node:assert/strict';
import { hudVector, identify } from './core.mjs';
import { readHudProfile, writeHudProfile, compatibleHudAspect, HUD_PROFILE_LIMIT, HUD_VECTOR_LENGTH } from './hud-profile.mjs';
import { readFileSync } from 'node:fs';

const {labels}=JSON.parse(readFileSync(new URL('../../weapon-catalog.json',import.meta.url),'utf8'));
const ids=new Set(Object.keys(labels)), crop=[.7,.8,.2,.1], aspect=16/9;
const pattern=vertical=>hudVector(Uint8Array.from({length:960},(_,i)=>
  (vertical?i%48:Math.floor(i/48))%8<4?255:0),48,20);
const vectors=new Map([['weapon_ak47',[pattern(true)]],['weapon_m4a1',[pattern(false)]]]);
const saved=writeHudProfile(crop,aspect,vectors);

test('an exported profile matches synthetic samples after importing on a different browser',()=>{
 const profile=readHudProfile(saved,ids);
 assert.deepEqual(profile.crop,crop);
 assert.equal(profile.aspect,aspect);
 assert.equal(identify(pattern(true),profile.refs),'weapon_ak47');
 assert.equal(identify(pattern(false),profile.refs),'weapon_m4a1');
 assert.equal(identify(null,profile.refs),null);
});

test('full catalog with six samples each fits the shareable file format',()=>{
 const all=new Map([...ids].map(id=>[id,Array(6).fill(pattern(true))]));
 const data=writeHudProfile(crop,aspect,all);
 assert.ok(data.length<HUD_PROFILE_LIMIT);
 assert.equal(readHudProfile(data,ids).refs.size,35);
});

test('malformed profiles and invalid samples are rejected',()=>{
 const good=JSON.parse(saved);
 for(const bad of [
  {...good,version:99}, {...good,aspect:null}, {...good,crop:[.5,.5,.7,.7]},
  {...good,samples:{unknown:good.samples.weapon_ak47}},
  {...good,samples:{weapon_ak47:[Array(HUD_VECTOR_LENGTH).fill(0)]}},
  {...good,samples:{weapon_ak47:[Array(HUD_VECTOR_LENGTH).fill(-1)]}},
  {...good,samples:{weapon_ak47:Array(7).fill(pattern(true))}},
  {...good,samples:{weapon_ak47:[[1,2,3]]}},
 ]) assert.throws(()=>readHudProfile(JSON.stringify(bad),ids));
 assert.throws(()=>readHudProfile(' '.repeat(HUD_PROFILE_LIMIT+1),ids),/limit/);
});

test('aspect is compatible across like-shaped resolutions, not different stream shapes',()=>{
 assert.ok(compatibleHudAspect(aspect,1920/1080));
 assert.ok(compatibleHudAspect(aspect,1280/720));
 assert.ok(!compatibleHudAspect(aspect,4/3));
 assert.ok(!compatibleHudAspect(aspect,NaN));
});
