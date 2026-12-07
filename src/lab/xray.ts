// Hosts the standalone X-Ray Mirror page (public/lab/xray.html) in an iframe.
// It is ~2.7 MB (embedded anatomy meshes), so it only loads when this tab is opened.

const PAGE = `${import.meta.env.BASE_URL}lab/xray.html`;

export function initXray(root: HTMLElement) {
  root.innerHTML = `
    <div class="lab-intro">
      <p>Face and hand tracking pinned to a real 3D anatomy dataset: see the skull, brain and muscles inside your own head,
      and the bones in your hand, live through your camera. It runs <b>on your device</b> and your video is never uploaded.
      <br/><span class="mono" style="font-size:12px;color:var(--dim)">Showing a preview with no camera. Anatomy: BodyParts3D, © DBCLS, CC BY-SA 2.1 JP. Not a medical tool.</span></p>
      <div class="lab-controls">
        <button class="btn primary small" type="button" id="xr-cam">● Use my camera</button>
        <button class="btn ghost small" type="button" id="xr-demo" disabled>▶ Preview</button>
        <a class="btn ghost small" href="${PAGE}" target="_blank" rel="noopener">Full screen ↗</a>
      </div>
    </div>
    <div id="xr-slot"><div class="xr-frame"></div></div>`;

  const slot = root.querySelector<HTMLElement>('#xr-slot')!;
  const camBtn = root.querySelector<HTMLButtonElement>('#xr-cam')!;
  const demoBtn = root.querySelector<HTMLButtonElement>('#xr-demo')!;
  let ro: ResizeObserver | null = null;
  let mode: 'off' | 'demo' | 'camera' = 'off';
  let lastHeight = '';

  // A brand-new iframe per load: replacing the element is the only reliable way to release the camera
  // and stop the page's render loop, and it avoids races between navigations.
  const load = (m: 'demo' | 'camera') => {
    mode = m;
    ro?.disconnect();
    const frame = document.createElement('iframe');
    frame.className = 'xr-frame';
    frame.title = 'X-Ray Mirror';
    frame.allow = 'camera';
    if (lastHeight) frame.style.height = lastHeight;
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      if (!doc?.body) return;
      const fit = () => { lastHeight = frame.style.height = `${doc.documentElement.scrollHeight}px`; };
      ro = new ResizeObserver(fit);
      ro.observe(doc.body);
      fit();
      if (m === 'camera') doc.getElementById('start')?.click();
    });
    frame.src = m === 'demo' ? `${PAGE}#demo` : PAGE;
    slot.replaceChildren(frame);
    camBtn.disabled = m === 'camera';
    demoBtn.disabled = m === 'demo';
  };

  camBtn.addEventListener('click', () => load('camera'));
  demoBtn.addEventListener('click', () => load('demo'));

  return {
    /** Called when the tab becomes visible. */
    show() { if (mode === 'off') load('demo'); },
    /** Called when the tab is hidden or scrolled away: stop the camera and the render loop. */
    stop() {
      if (mode === 'off') return;
      ro?.disconnect();
      const ph = document.createElement('div');
      ph.className = 'xr-frame';
      if (lastHeight) ph.style.height = lastHeight;
      slot.replaceChildren(ph);
      mode = 'off';
      camBtn.disabled = false;
      demoBtn.disabled = false;
    },
  };
}
