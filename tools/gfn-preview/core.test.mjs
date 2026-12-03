import assert from 'node:assert/strict';
import {test} from 'node:test';
import {camera,hudVector,identify} from './core.mjs';
const W=128,H=72;
const noise=(x,y,s=0)=>{let h=Math.imul(x+541,1597334677)^Math.imul(y+125,3812015801)^s;h=Math.imul(h^(h>>>16),2246822507);return (h^(h>>>13))&255;};
const frame=(dx=0,dy=0,s=0)=>Uint8Array.from({length:W*H},(_,i)=>noise(i%W-dx,Math.floor(i/W)-dy,s));
test('estimates inverse camera direction from consistent video motion only',()=>{
 assert.deepEqual(camera(frame(),frame(-4,2),W,H).map(n=>Math.round(n)),[4,-2]);
 assert.equal(camera(frame(),frame(),W,H),null);
 assert.equal(camera(frame(),frame(0,0,8123),W,H),null);
});
test('recognizes distinct learned HUD patterns and rejects ambiguity and blank',()=>{
 const vector=(kind)=>hudVector(Uint8Array.from({length:48*20},(_,i)=>{
  const x=i%48,y=Math.floor(i/48);
  return (kind===0?(x>5&&x<35&&y>5&&y<10):(x>31&&x<36&&y>3&&y<17))?235:10;
 }),48,20);
 const a=vector(0),b=vector(1);
 assert.equal(identify(a,new Map([['a',[a]],['b',[b]]])),'a');
 assert.equal(identify(b,new Map([['a',[a]],['b',[b]]])),'b');
 assert.equal(identify(a,new Map([['a',[a]],['b',[a]]])),null);
 assert.equal(identify(hudVector(new Uint8Array(48*20),48,20),new Map([['a',[a]]])),null);
});
