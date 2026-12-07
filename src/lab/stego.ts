import { hiddenMessage } from '../content';
import { esc, sleep, reducedMotion } from '../util';

const S = 320;

/** Deterministic grayscale cover: a "wavelet interference" lens on a dark, slightly noisy field. */
function makeCover(): Uint8ClampedArray {
  const px = new Uint8ClampedArray(S * S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cx = S / 2, cy = S / 2;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = x - cx, dy = y - cy;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      let v = 34 + Math.round((rnd() - 0.5) * 2.4);
      if (r < 128) {
        const f = Math.cos((r / 128) * Math.PI * 0.5);
        const w = 0.5 + 0.5 * Math.sin(r / 5.5 - a * 3 + Math.sin(dx / 23) * 2) * Math.cos(dy / 17 + r / 40);
        v = Math.round(64 + 176 * w * f);
      }
      px[y * S + x] = Math.min(240, Math.max(8, v));
    }
  return px;
}

function hist(px: Uint8ClampedArray) {
  const h = new Uint32Array(256);
  for (const v of px) h[v]++;
  return h;
}

function toBits(msg: string): number[] {
  const bytes = new TextEncoder().encode(msg);
  const bits: number[] = [];
  const push = (n: number, len: number) => { for (let i = len - 1; i >= 0; i--) bits.push((n >> i) & 1); };
  push(bytes.length, 16);
  bytes.forEach((b) => push(b, 8));
  return bits;
}

function embed(cover: Uint8ClampedArray, msg: string) {
  const h = hist(cover);
  let P = 0;
  for (let v = 1; v < 255; v++) if (h[v] > h[P]) P = v;
  let Z = P + 1;
  while (Z < 256 && h[Z] !== 0) Z++;
  if (Z >= 256) throw new Error('no zero bin');
  const bits = toBits(msg);
  if (bits.length > h[P]) throw new Error(`payload ${bits.length} bits exceeds capacity ${h[P]}`);
  const out = new Uint8ClampedArray(cover);
  for (let i = 0; i < out.length; i++) if (out[i] > P && out[i] < Z) out[i]++;
  let k = 0;
  for (let i = 0; i < out.length && k < bits.length; i++) if (out[i] === P) { if (bits[k]) out[i] = P + 1; k++; }
  return { stego: out, P, Z, capacity: h[P], bits };
}

function extract(stego: Uint8ClampedArray, P: number, Z: number) {
  const out = new Uint8ClampedArray(stego);
  const bits: number[] = [];
  for (let i = 0; i < out.length; i++) {
    if (out[i] === P) bits.push(0);
    else if (out[i] === P + 1) { bits.push(1); out[i] = P; }
  }
  for (let i = 0; i < out.length; i++) if (out[i] > P + 1 && out[i] <= Z) out[i]--;
  const read = (off: number, len: number) => bits.slice(off, off + len).reduce((a, b) => (a << 1) | b, 0);
  const n = read(0, 16);
  const bytes = new Uint8Array(n);
  for (let j = 0; j < n; j++) bytes[j] = read(16 + j * 8, 8);
  return { restored: out, message: new TextDecoder().decode(bytes), bits: bits.slice(0, 16 + n * 8) };
}

function psnr(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let mse = 0;
  for (let i = 0; i < a.length; i++) mse += (a[i] - b[i]) ** 2;
  mse /= a.length;
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}

function paint(cv: HTMLCanvasElement, px: Uint8ClampedArray, mode: 'gray' | 'diff' = 'gray', ref?: Uint8ClampedArray) {
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < px.length; i++) {
    const o = i * 4;
    if (mode === 'gray') { img.data[o] = img.data[o + 1] = img.data[o + 2] = px[i]; }
    else {
      const d = Math.abs(px[i] - (ref ? ref[i] : 0));
      img.data[o] = d ? 200 : 8; img.data[o + 1] = d ? 255 : 10; img.data[o + 2] = d ? 77 : 12;
    }
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function drawHist(cv: HTMLCanvasElement, a: Uint32Array, b: Uint32Array | null, P: number | null, Z: number | null) {
  const dpr = Math.min(2, window.devicePixelRatio);
  const W = cv.clientWidth || 400, H = cv.clientHeight || 150;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);
  const max = Math.sqrt(Math.max(...a, ...(b ?? [])));
  const bw = W / 256;
  const bars = (h: Uint32Array, color: string) => {
    ctx.fillStyle = color;
    for (let v = 0; v < 256; v++) { const hh = (Math.sqrt(h[v]) / max) * (H - 18); ctx.fillRect(v * bw, H - 14 - hh, Math.max(1, bw - 0.3), hh); }
  };
  bars(a, 'rgba(90,174,224,0.55)');
  if (b) bars(b, 'rgba(54,182,160,0.65)');
  ctx.font = '10px Geist Mono, monospace';
  ctx.fillStyle = '#56605b';
  ctx.fillText('0', 0, H - 2); ctx.fillText('255', W - 20, H - 2);
  const mark = (v: number, label: string, c: string) => {
    ctx.strokeStyle = c; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(v * bw + bw / 2, 0); ctx.lineTo(v * bw + bw / 2, H - 14); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = c; ctx.fillText(label, v * bw + 4, label.startsWith('zero') ? 24 : 10);
  };
  if (P != null) mark(P, `peak P=${P}`, '#36b6a0');
  if (Z != null) mark(Z, `zero Z=${Z}`, '#ff6a3d');
}

export function initStego(root: HTMLElement) {
  root.innerHTML = `
    <div class="lab-intro">
      <p>My PhD was <b>reversible data hiding</b>: hide a secret inside an image so well the eye can't see it — and then
      recover both the secret <i>and</i> the original image, bit-for-bit. This image already carries a message.
      Below is a real histogram-shifting embedder running in your browser.</p>
      <div class="lab-controls">
        <button class="btn primary small" type="button" id="st-extract">⇣ Extract hidden message</button>
        <button class="btn ghost small" type="button" id="st-reset">↺ Reset</button>
      </div>
    </div>
    <div class="st-grid">
      <div class="st-cell"><canvas id="st-a"></canvas><div class="cap"><span>cover (original)</span><span id="st-a-cap">320×320 · 8-bit</span></div></div>
      <div class="st-cell"><canvas id="st-b"></canvas><div class="cap"><span id="st-b-label">stego (carries payload)</span><span id="st-b-cap"></span></div></div>
      <div class="st-cell"><canvas id="st-c"></canvas><div class="cap"><span id="st-c-label">|stego − cover| · changed pixels</span><span id="st-c-cap"></span></div></div>
    </div>
    <div class="st-bottom">
      <div>
        <div class="st-cell"><canvas class="st-hist" id="st-h"></canvas><div class="cap"><span><span style="color:var(--cyan)">■</span> cover &nbsp;<span style="color:var(--acid)">■</span> stego</span><span>histogram (√ scale)</span></div></div>
        <div class="st-stats">
          <div><b id="st-psnr">—</b><span>PSNR (dB) · >40 is invisible</span></div>
          <div><b id="st-payload">—</b><span>payload bits / capacity</span></div>
          <div><b id="st-changed">—</b><span>pixels changed</span></div>
          <div><b id="st-restore">—</b><span>pixels differing after restore</span></div>
        </div>
      </div>
      <div>
        <div class="st-msg" id="st-msg"><span class="bits">payload: ████████ (locked)</span>Press “Extract hidden message”.</div>
        <form id="st-form" style="display:flex;gap:8px;margin-top:10px">
          <input id="st-input" maxlength="220" placeholder="…or hide your own message" style="flex:1;min-width:0;background:var(--bg);border:1px solid var(--line-2);border-radius:8px;color:var(--text);padding:8px 10px;font:13px var(--mono)" />
          <button class="btn ghost small" type="submit">Embed</button>
        </form>
        <div class="st-explain"><ol>
          <li>Find the histogram's <span style="color:var(--acid)">peak</span> bin P and an empty <span style="color:var(--warn)">zero</span> bin Z.</li>
          <li>Shift every value in (P, Z) up by one, opening a gap at P+1.</li>
          <li>Each pixel equal to P now carries one bit: stay P → 0, move to P+1 → 1.</li>
          <li>Reverse it to read the bits and restore the cover exactly.</li>
        </ol></div>
      </div>
    </div>`;

  const q = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const [ca, cb, cc, ch] = ['st-a', 'st-b', 'st-c', 'st-h'].map((id) => q<HTMLCanvasElement>(id));
  const msgEl = q('st-msg');
  const cover = makeCover();
  const coverH = hist(cover);
  let state = embed(cover, hiddenMessage);
  let busy = false;

  const showEmbedded = () => {
    paint(ca, cover);
    paint(cb, state.stego);
    paint(cc, state.stego, 'diff', cover);
    q('st-b-label').textContent = 'stego (carries payload)';
    q('st-c-label').textContent = '|stego − cover| · changed pixels';
    let changed = 0;
    for (let i = 0; i < cover.length; i++) if (cover[i] !== state.stego[i]) changed++;
    q('st-psnr').textContent = psnr(cover, state.stego).toFixed(2);
    q('st-payload').textContent = `${state.bits.length.toLocaleString()} / ${state.capacity.toLocaleString()}`;
    q('st-changed').textContent = `${changed.toLocaleString()} (${((changed / cover.length) * 100).toFixed(1)}%)`;
    q('st-restore').textContent = '—';
    q('st-b-cap').textContent = `P=${state.P} Z=${state.Z}`;
    q('st-c-cap').textContent = 'max |Δ| = 1';
    drawHist(ch, coverH, hist(state.stego), state.P, state.Z);
  };

  async function doExtract() {
    if (busy) return;
    busy = true;
    const { restored, message, bits } = extract(state.stego, state.P, state.Z);
    const fast = reducedMotion();
    msgEl.innerHTML = `<span class="bits"></span><span class="txt"></span>`;
    const bitsEl = msgEl.querySelector('.bits')!, txt = msgEl.querySelector('.txt')!;
    const chunk = 24;
    for (let i = 0; i < bits.length; i += chunk) {
      bitsEl.textContent = bits.slice(Math.max(0, i - 200), i + chunk).join('');
      if (!fast) await sleep(8);
    }
    for (let i = 0; i < message.length; i++) {
      txt.textContent = message.slice(0, i + 1);
      if (!fast) await sleep(14);
    }
    txt.innerHTML = esc(message).replace(/([\w.+-]+@[\w.-]+\.\w+)/, '<a href="mailto:$1" style="color:var(--cyan)">$1</a>');
    paint(cb, restored);
    paint(cc, restored, 'diff', cover);
    q('st-b-label').textContent = 'restored image';
    q('st-c-label').textContent = '|restored − cover|';
    q('st-c-cap').textContent = 'all black = identical';
    let diff = 0;
    for (let i = 0; i < cover.length; i++) if (cover[i] !== restored[i]) diff++;
    q('st-restore').textContent = diff === 0 ? '0 ✓ lossless' : String(diff);
    q('st-psnr').textContent = '∞';
    drawHist(ch, coverH, hist(restored), state.P, state.Z);
    busy = false;
  }

  q('st-extract').addEventListener('click', doExtract);
  q('st-reset').addEventListener('click', () => {
    state = embed(cover, hiddenMessage);
    msgEl.innerHTML = '<span class="bits">payload: ████████ (locked)</span>Press “Extract hidden message”.';
    showEmbedded();
  });
  q<HTMLFormElement>('st-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = q<HTMLInputElement>('st-input').value.trim();
    if (!v) return;
    try {
      state = embed(cover, v);
      msgEl.innerHTML = `<span class="bits">payload: ${state.bits.length} bits embedded</span>Your message is now hidden in the image. Extract it ↑`;
      showEmbedded();
    } catch (err) {
      msgEl.textContent = (err as Error).message;
    }
  });

  // Paint lazily (canvas sizes depend on layout being visible)
  return { show: showEmbedded };
}
