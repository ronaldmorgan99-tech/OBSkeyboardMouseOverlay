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

test('compaction keeps a one-report reversal and both button boundaries at high poll rates', () => {
  const trail = new Trail();
  let t = 0;
  for (let i=0; i<1700; i++) trail.add(1,0,t++,false);
  trail.add(0,-98,t++,true);
  trail.add(0,98,t++,true);
  for (let i=0; i<2700; i++) trail.add(1,0,t++,false);

  const path = trail.path();
  const pressed = path.findIndex(p => p.firing);
  assert.deepEqual(path[pressed-1], {x:1700,y:0,firing:false});
  assert.deepEqual(path[pressed], {x:1700,y:-98,firing:true});
  assert.deepEqual(path[pressed+1], {x:1700,y:0,firing:true});
  assert.equal(path.filter(p => p.firing).length, 2);
  assert.deepEqual(path.at(-1), {x:4400,y:0,firing:false});
});

test('dense button alternation never produces a false connector', () => {
  const trail = new Trail();
  for (let i=1; i<=LIMIT*4; i++) trail.add(1,0,i,i%2===0);
  const path = trail.path();
  assert.ok(path.length<=LIMIT);
  for (let i=1; i<path.length; i++) {
    assert.equal(path[i].x-path[i-1].x,1);
    assert.equal(path[i].firing,path[i].x%2===0);
  }
});
