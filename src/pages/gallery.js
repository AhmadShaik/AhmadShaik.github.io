// Gallery lightbox: click a photo to open it, arrows / swipe to move, Esc to close.
(() => {
  const dlg = document.querySelector('.lb');
  const items = [...document.querySelectorAll('.g-item button')];
  if (!dlg || !items.length) return;
  const img = dlg.querySelector('img');
  const cap = dlg.querySelector('figcaption');
  let i = 0;
  let opener = null;

  const show = (n) => {
    i = (n + items.length) % items.length;
    const b = items[i];
    img.src = b.dataset.full;
    img.alt = b.dataset.alt || '';
    cap.textContent = b.dataset.cap || '';
    cap.hidden = !b.dataset.cap;
    const one = items.length < 2;
    dlg.querySelector('.lb-prev').hidden = one;
    dlg.querySelector('.lb-next').hidden = one;
  };
  items.forEach((b, n) => b.addEventListener('click', () => { opener = b; show(n); dlg.showModal(); }));
  dlg.querySelector('.lb-prev').addEventListener('click', () => show(i - 1));
  dlg.querySelector('.lb-next').addEventListener('click', () => show(i + 1));
  dlg.querySelector('.lb-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { img.removeAttribute('src'); opener?.focus(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
  let x0 = null;
  dlg.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();
