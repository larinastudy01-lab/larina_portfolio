/* Applied before paint; storage is optional, including in privacy mode. */
(() => {
  try {
    const theme = localStorage.getItem('larina-theme') || 'system';
    document.documentElement.dataset.theme = ['light', 'dark'].includes(theme) ? theme : 'system';
    document.documentElement.dataset.reading = localStorage.getItem('larina-reading') === 'true';
    document.documentElement.dataset.motion = localStorage.getItem('larina-motion') === 'true' ? 'reduce' : 'system';
  } catch { document.documentElement.dataset.theme = 'system'; }
})();
