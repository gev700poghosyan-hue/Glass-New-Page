// Shared Pomodoro logic — loaded by the new tab page and by the background service worker,
// so the timer state machine lives in exactly one place.
var PomoCore = {
  KEY: 'gh:pomo',
  MODES: {
    focus: { label: 'Focus', color: 'var(--accent)' },
    short: { label: 'Break', color: '#8ff0c1' },
    long: { label: 'Long break', color: '#b9a6ff' },
  },

  today() { return new Date().toDateString(); },

  defaults() {
    return {
      mode: 'focus', running: false, endAt: 0, remaining: 25 * 60e3,
      count: 0, day: PomoCore.today(), every: 4, autoStart: false,
      durations: { focus: 25, short: 5, long: 15 }, lastDone: null,
    };
  },

  normalize(p) {
    const d = PomoCore.defaults();
    p = { ...d, ...(p || {}), durations: { ...d.durations, ...((p && p.durations) || {}) } };
    if (p.day !== PomoCore.today()) { p.count = 0; p.day = PomoCore.today(); }
    return p;
  },

  duration(p, mode = p.mode) { return p.durations[mode] * 60e3; },

  left(p, now = Date.now()) { return p.running ? Math.max(0, p.endAt - now) : p.remaining; },

  // Move to the next phase. `counted` is false when the user skips instead of finishing.
  advance(p, { now = Date.now(), counted = true } = {}) {
    const n = PomoCore.normalize(p);
    const finished = n.mode;
    if (finished === 'focus') {
      if (counted) n.count++;
      n.mode = counted && n.count % n.every === 0 ? 'long' : 'short';
    } else {
      n.mode = 'focus';
    }
    n.remaining = PomoCore.duration(n);
    n.running = counted && n.autoStart;
    n.endAt = n.running ? now + n.remaining : 0;
    if (counted) n.lastDone = { mode: finished, at: now };
    return n;
  },

  message(finished, next) {
    return finished === 'focus'
      ? { title: 'Focus session complete', body: `Nice work. Take a ${next.durations[next.mode]}-minute ${next.mode === 'long' ? 'long break' : 'break'}.` }
      : { title: 'Break is over', body: `Ready for ${next.durations.focus} minutes of focus?` };
  },
};
