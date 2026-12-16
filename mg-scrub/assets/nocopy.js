/* MG SCRUB: block copying of page text and saving of images.
   This is deterrence only: a screenshot or view-source is always possible. */
(() => {
  try { if (window.top !== window.self) { window.top.location = window.self.location.href; } } catch (e) {}
  const isField = (el) => el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]');
  const isCopyable = (el) => el && el.closest && el.closest('.copyable, #transferNum, .copy-num, .code__value');
  document.addEventListener('contextmenu', (e) => {
    if (isField(e.target) || isCopyable(e.target)) return;
    e.preventDefault();
  }, { passive: false });
  document.addEventListener('copy', (e) => {
    if (isField(e.target) || isCopyable(e.target)) return;
    e.preventDefault();
  });
  document.addEventListener('cut', (e) => {
    if (isField(e.target)) return;
    e.preventDefault();
  });
  document.addEventListener('dragstart', (e) => {
    if (e.target && e.target.tagName === 'IMG') e.preventDefault();
  });
  document.addEventListener('selectstart', (e) => {
    if (isField(e.target) || isCopyable(e.target)) return;
    e.preventDefault();
  });
  document.querySelectorAll('img').forEach((img) => {
    img.setAttribute('draggable', 'false');
    img.addEventListener('dragstart', (e) => e.preventDefault());
  });
})();
