// Runs before first paint: restore the last background and glass settings so a new tab never flashes.
try {
  const root = document.documentElement;
  const bg = localStorage.getItem('gh:bgcache');
  if (bg) root.style.setProperty('--bg-boot', bg);
  const vars = JSON.parse(localStorage.getItem('gh:vars') || '{}');
  for (const k in vars) root.style.setProperty(k, vars[k]);
} catch (e) { /* storage unavailable — defaults apply */ }
