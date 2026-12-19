importScripts('js/pomo-core.js');

const MUSIC_MATCHES = [
  'https://open.spotify.com/*',
  'https://music.youtube.com/*',
  'https://www.youtube.com/*',
  'https://music.yandex.ru/*',
  'https://music.yandex.com/*',
  'https://music.yandex.by/*',
  'https://music.yandex.kz/*',
];
const PLAYERS = 'players';

// Storage writes are read-modify-write, so run them one at a time.
let queue = Promise.resolve();
const serial = fn => (queue = queue.then(fn).catch(err => console.warn(err)));

/* ---------------- music: now-playing registry ---------------- */
function siteOf(url) {
  const host = new URL(url).hostname;
  if (host === 'open.spotify.com') return 'spotify';
  if (host === 'music.youtube.com') return 'ytmusic';
  if (host.endsWith('youtube.com')) return 'youtube';
  if (host.startsWith('music.yandex.')) return 'yandex';
  return 'other';
}

async function updatePlayers(mutate) {
  const players = (await chrome.storage.session.get(PLAYERS))[PLAYERS] || {};
  mutate(players);
  await chrome.storage.session.set({ [PLAYERS]: players });
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === 'pomo:complete') { serial(() => completePomo(msg.endAt)); return; }
  const tab = sender.tab;
  if (!tab) return;
  if (msg?.type === 'media:state') {
    serial(() => updatePlayers(players => {
      if (!msg.state) { delete players[tab.id]; return; }
      const prev = players[tab.id];
      players[tab.id] = {
        ...msg.state,
        tabId: tab.id,
        windowId: tab.windowId,
        site: siteOf(sender.url || tab.url),
        activeAt: msg.state.playing ? Date.now() : prev?.activeAt || Date.now(),
      };
    }));
  } else if (msg?.type === 'media:gone') {
    serial(() => updatePlayers(players => { delete players[tab.id]; }));
  }
});

chrome.tabs.onRemoved.addListener(tabId => serial(() => updatePlayers(players => { delete players[tabId]; })));

// Content scripts only load on page load — attach to music tabs that were already open.
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: MUSIC_MATCHES });
  for (const t of tabs) {
    try {
      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content/media-main.js'], world: 'MAIN' });
      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content/media-bridge.js'] });
    } catch { /* tab may be discarded or still loading */ }
  }
});

/* ---------------- pomodoro ---------------- */
async function completePomo(expectedEndAt) {
  const p = (await chrome.storage.local.get(PomoCore.KEY))[PomoCore.KEY];
  if (!p || !p.running) return;
  if (expectedEndAt && p.endAt !== expectedEndAt) return;
  if (p.endAt - Date.now() > 1500) { chrome.alarms.create('pomo', { when: p.endAt }); return; }

  const next = PomoCore.advance(p);
  await chrome.storage.local.set({ [PomoCore.KEY]: next });
  if (next.running) chrome.alarms.create('pomo', { when: next.endAt });

  const { title, body } = PomoCore.message(p.mode, next);
  chrome.notifications.create('pomo-' + Date.now(), {
    type: 'basic', iconUrl: 'icons/icon128.png', title, message: body, priority: 2,
  });
}

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === 'pomo') serial(() => completePomo());
});
