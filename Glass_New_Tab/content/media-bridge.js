// Isolated-world relay between the page script (media-main.js) and the extension.
(() => {
  if (window.__glassHomeBridge) return;
  window.__glassHomeBridge = true;

  const send = msg => {
    try { chrome.runtime.sendMessage(msg).catch(() => {}); } catch { /* extension was reloaded */ }
  };

  window.addEventListener('glasshome:state', e => {
    let state = null;
    try { state = JSON.parse(e.detail); } catch { return; }
    send({ type: 'media:state', state });
  });

  chrome.runtime.onMessage.addListener(msg => {
    if (msg?.type === 'media:cmd') {
      window.dispatchEvent(new CustomEvent('glasshome:cmd', { detail: JSON.stringify({ action: msg.action, value: msg.value }) }));
    }
  });

  window.addEventListener('pagehide', () => send({ type: 'media:gone' }));
  // Announce immediately in case the page script loaded before us.
  window.dispatchEvent(new CustomEvent('glasshome:cmd', { detail: JSON.stringify({ action: 'ping' }) }));
})();
