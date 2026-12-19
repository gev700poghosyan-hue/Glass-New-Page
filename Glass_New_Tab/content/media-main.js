// Runs in the page's own JS world at document_start.
// Music sites register Media Session handlers (the same ones your keyboard media keys trigger).
// We record those handlers so the new tab can call them, and report what's playing.
(() => {
  if (window.__glassHomeMedia) return;
  window.__glassHomeMedia = true;

  const ms = navigator.mediaSession;
  const handlers = {};
  let posState = null;

  if (ms) {
    const setHandler = ms.setActionHandler.bind(ms);
    ms.setActionHandler = (action, fn) => {
      handlers[action] = fn;
      return setHandler(action, fn);
    };
    if (ms.setPositionState) {
      const setPos = ms.setPositionState.bind(ms);
      ms.setPositionState = s => {
        posState = s && s.duration ? { ...s, at: Date.now() } : null;
        return setPos(s);
      };
    }
  }

  // Track media elements, including ones never attached to the DOM (Spotify).
  const media = new Set();
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    media.add(this);
    return origPlay.apply(this, args);
  };
  document.addEventListener('play', e => { if (e.target instanceof HTMLMediaElement) media.add(e.target); }, true);

  const activeMedia = () => {
    let fallback = null;
    for (const m of media) {
      if (!m.paused && !m.ended) return m;
      fallback = m;
    }
    return fallback || document.querySelector('video, audio');
  };

  // Last-resort buttons for when the site didn't register a handler.
  const host = location.hostname;
  const SEL = host === 'open.spotify.com'
    ? { play: '[data-testid="control-button-playpause"]', next: '[data-testid="control-button-skip-forward"]', prev: '[data-testid="control-button-skip-back"]' }
    : host === 'music.youtube.com'
      ? { play: '#play-pause-button', next: '.next-button', prev: '.previous-button' }
      : host.endsWith('youtube.com')
        ? { play: '.ytp-play-button', next: '.ytp-next-button', prev: null }
        : {
          play: null,
          next: 'button[aria-label*="next" i], button[aria-label*="следующ" i]',
          prev: 'button[aria-label*="previous" i], button[aria-label*="предыдущ" i]',
        };
  const click = sel => {
    const el = sel && document.querySelector(sel);
    if (el) el.click();
    return !!el;
  };

  const bestArt = art => {
    if (!art || !art.length) return null;
    const size = a => parseInt(String(a.sizes || '0').split('x')[0], 10) || 0;
    const pick = [...art].sort((a, b) => size(b) - size(a))[0];
    try { return new URL(pick.src, location.href).href; } catch { return null; }
  };

  function snapshot() {
    const md = ms && ms.metadata;
    const el = activeMedia();
    const playing = el ? !el.paused && !el.ended : ms?.playbackState === 'playing';
    let title = md?.title || '';
    let artist = md?.artist || '';
    // no metadata: fall back to the tab title, but ignore muted autoplay previews (YouTube's home feed)
    if (!title && el && el.duration && !el.muted) title = document.title.replace(/^\(\d+\)\s*/, '').replace(/ [-–|] YouTube.*$/, '');
    if (!title) return null; // nothing loaded on this page

    let duration = null, position = null;
    if (posState) {
      duration = posState.duration;
      const drift = playing ? ((Date.now() - posState.at) / 1000) * (posState.playbackRate || 1) : 0;
      position = Math.min(duration, posState.position + drift);
    } else if (el && isFinite(el.duration) && el.duration > 0) {
      duration = el.duration;
      position = el.currentTime;
    }

    return {
      title, artist, album: md?.album || '',
      artwork: bestArt(md?.artwork),
      playing, duration, position,
      can: {
        prev: !!handlers.previoustrack || !!(SEL.prev && document.querySelector(SEL.prev)) || !!el,
        next: !!handlers.nexttrack || !!(SEL.next && document.querySelector(SEL.next)),
        seek: !!handlers.seekto || !!el,
      },
    };
  }

  function run(action, value) {
    const el = activeMedia();
    const playing = snapshot()?.playing;
    const call = (name, extra) => {
      if (!handlers[name]) return false;
      handlers[name]({ action: name, ...extra });
      return true;
    };
    if (action === 'toggle') {
      if (call(playing ? 'pause' : 'play')) return;
      if (click(SEL.play)) return;
      if (el) playing ? el.pause() : el.play();
    } else if (action === 'next') {
      call('nexttrack') || click(SEL.next);
    } else if (action === 'prev') {
      if (call('previoustrack') || click(SEL.prev)) return;
      if (el) el.currentTime = 0;
    } else if (action === 'seek') {
      if (call('seekto', { seekTime: value, fastSeek: false })) return;
      if (el) el.currentTime = value;
    }
  }

  // Report changes: always when the track or play state changes, otherwise only after a seek.
  let lastKey = '', lastPos = null, lastAt = 0, lastPlaying = false;
  function tick(force) {
    const s = snapshot();
    const key = JSON.stringify(s && { ...s, position: undefined });
    const now = Date.now();
    const expected = lastPos == null ? null : lastPos + (lastPlaying ? (now - lastAt) / 1000 : 0);
    const seeked = s?.position != null && expected != null && Math.abs(s.position - expected) > 2;
    if (!force && key === lastKey && !seeked) return;
    lastKey = key;
    lastPos = s?.position ?? null;
    lastAt = now;
    lastPlaying = !!s?.playing;
    window.dispatchEvent(new CustomEvent('glasshome:state', { detail: JSON.stringify(s ? { ...s, sentAt: now } : null) }));
  }

  window.addEventListener('glasshome:cmd', e => {
    let msg;
    try { msg = JSON.parse(e.detail); } catch { return; }
    if (msg.action === 'ping') return tick(true);
    try { run(msg.action, msg.value); } catch (err) { console.warn('[Glass Home]', err); }
    setTimeout(() => tick(true), 150);
    setTimeout(() => tick(true), 700);
  });

  setInterval(tick, 1000);
})();
