import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const Pacer = runInNewContext(readFileSync(new URL('../frame-pacer.js', import.meta.url), 'utf8') + '\nRoomscapeFramePacer');
for (const [hz,cap,expected] of [[60,30,30],[90,30,30],[120,30,30],[144,30,28.8],[60,60,60],[90,60,45],[120,60,60],[144,60,48]]) {
  const p = new Pacer();
  let frames = 0, total = 0, worst = 0;
  for (let n=0;n<=hz*12;n++) {
    const now = n*1000/hz + Math.sin(n*1.23)*1.55;
    const dt = p.next(now,cap);
    if (dt === null) continue;
    total += dt;
    if (n>hz*2) {
      frames++;
      worst = Math.max(worst,dt);
      assert(!p.overloaded(dt,4));
    }
  }
  console.log(hz,cap,frames/10,worst.toFixed(2));
  assert(Math.abs(frames/10-expected)<.2);
  assert(Math.abs(total-12000)<45);
  assert(worst<1000/expected+4);
}
const p=new Pacer();
p.next(0,30);
assert.equal(p.overloaded(180,150),false);
assert(Array.from({length:60},()=>p.overloaded(50,10)).some(Boolean));
p.reset();
assert.equal(p.next(60000,30),0);
// Switching battery modes mid-game must change cadence without a long pause.
for (const hz of [120, 90, 60, 120]) {
  for (let i = 0; i < 90; i++) p.next(p.previous + 1000 / hz, 60);
  assert.equal(p.refresh, hz);
}
