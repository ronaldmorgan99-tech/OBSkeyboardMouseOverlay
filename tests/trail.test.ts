import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Trail,IDLE,HOLD,FADE,LIMIT} from '../src/trail.ts';

test('look and firing strokes retain the relative 2-D path',()=>{
  const t=new Trail();
  t.add(10,0,100,false);
  t.add(0,-20,112,true);
  t.add(-4,5,137,true);
  assert.deepEqual(t.path(),[{x:0,y:0,firing:false},{x:10,y:0,firing:false},{x:10,y:-20,firing:true},{x:6,y:-15,firing:true}]);
  assert.equal(t.extentX,10); assert.equal(t.extentY,20);
});
test('hold, fade, and restart without a return line',()=>{
  const t=new Trail(); t.add(8,4,100,false);
  assert.equal(t.opacity(100+IDLE+HOLD),1);
  assert.equal(t.opacity(100+IDLE+HOLD+FADE/2),.5);
  assert.equal(t.opacity(100+IDLE+HOLD+FADE),0);
  t.add(-2,3,100+IDLE,false);
  assert.deepEqual(t.path(),[{x:0,y:0,firing:false},{x:-2,y:3,firing:false}]);
});
test('bounded at high poll rates without losing the final point or overall extent',()=>{
  const t=new Trail();
  for(let i=0;i<25001;i++) t.add(1,(i%2?1:-1),i/4,false);
  assert.ok(t.path().length<=LIMIT);
  assert.deepEqual(t.path().at(-1),{x:25001,y:-1,firing:false});
  assert.equal(t.extentX,25001);
  assert.equal(t.path()[0].x,0);
  t.add(NaN,1,100000,false); assert.equal(t.extentX,25001);
});
