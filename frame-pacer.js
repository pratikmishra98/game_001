// Use animation callback timestamps, not device model or battery status.
class RoomscapeFramePacer {
  constructor() {
    this.samples = [];
    this.refresh = 60;
    this.reset();
  }

  reset() {
    this.samples.length = 0;
    this.previous = this.rendered = null;
    this.interval = this.due = 0;
    this.resetLoad();
  }

  resetLoad() {
    this.frames = this.late = this.windowMs = this.slowWindows = 0;
  }

  sample(now) {
    const delta = now - this.previous;
    if (this.previous !== null && delta > 0 && delta < 100) this.samples.push(delta);
    this.previous = now;
    if (this.samples.length < 36) return;
    // A few dropped callbacks should not look like a display mode change.
    // Average groups of callbacks so a slightly early tick and the late
    // one after it cancel out. Discard outlier groups via the median.
    const groups = [];
    for (let i = 0; i < 36; i += 6) {
      let span = 0;
      for (let j = i; j < i + 6; j++) span += this.samples[j];
      groups.push(span);
    }
    groups.sort((a, b) => a - b);
    const rate = 6000 / groups[2];
    this.samples.length = 0;
    const standard = [60, 72, 75, 80, 90, 96, 100, 120, 144, 165, 180, 240];
    const nearest = standard.reduce((a, b) => Math.abs(a - rate) < Math.abs(b - rate) ? a : b);
    if (Math.abs(rate - nearest) < nearest * .05) this.refresh = nearest;
  }

  target(cap) {
    // For instance, present every other tick at 90 Hz instead of alternating
    // between one and two ticks in pursuit of 60 FPS.
    const rate = this.refresh / Math.ceil(this.refresh / cap);
    return rate >= cap * .75 ? rate : cap;
  }

  next(now, cap) {
    this.sample(now);
    const interval = 1000 / this.target(cap);
    const tolerance = .48 * 1000 / this.refresh;
    if (this.interval !== interval || now >= this.due + interval) {
      this.interval = interval;
      this.due = now;
    }
    if (now + tolerance < this.due) return null;
    const elapsed = this.rendered === null ? 0 : now - this.rendered;
    this.rendered = now;
    this.due += interval;
    return elapsed;
  }

  overloaded(elapsed, cost) {
    if (elapsed <= 0 || elapsed > 250) return false;
    this.windowMs += elapsed;
    this.frames++;
    if (elapsed > this.interval * 1.32 || cost > this.interval * .8) this.late++;
    if (this.windowMs < 1200) return false;
    this.slowWindows = this.late >= this.frames * .18 ? this.slowWindows + 1 : 0;
    this.frames = this.late = this.windowMs = 0;
    if (this.slowWindows < 2) return false;
    this.slowWindows = 0;
    return true;
  }
}
