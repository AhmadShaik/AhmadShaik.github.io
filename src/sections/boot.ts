import { reducedMotion, sleep } from '../util';

const LINES: [string, string][] = [
  ['$ ', 'python -m portfolio.serve --model ahmad-shaik-phd'],
  ['', 'loading checkpoint shards: ██████████ 7/7'],
  ['', 'tokenizer: documents, contracts, invoices ✓'],
  ['', 'vision backbone: 150+ cameras · TensorRT engine ✓'],
  ['', 'retriever: hybrid (bm25 + dense) ✓'],
  ['', 'team: 20 data scientists attached ✓'],
  ['', 'steganographic payload detected in /lab … ignoring for now'],
  ['ok', 'ready · listening on https://you'],
];

/** Plays once per session; resolves when the site should reveal. */
export async function runBoot(): Promise<void> {
  const boot = document.getElementById('boot')!;
  const log = document.getElementById('boot-log')!;
  let skipped = false;
  const finish = () => {
    boot.classList.add('done');
    try { sessionStorage.setItem('booted', '1'); } catch { /* private mode */ }
  };

  let seen = false;
  try { seen = sessionStorage.getItem('booted') === '1'; } catch { /* ignore */ }
  if (seen || reducedMotion() || document.documentElement.dataset.mode === 'exec') {
    finish();
    return;
  }

  const skip = () => { skipped = true; };
  document.getElementById('boot-skip')!.addEventListener('click', skip);
  window.addEventListener('keydown', skip, { once: true });
  boot.addEventListener('click', skip);

  for (const [kind, text] of LINES) {
    if (skipped) break;
    const line = document.createElement('div');
    line.innerHTML = kind === '$ ' ? `<span class="ok">$ </span><span class="hi"></span>` : `<span class="${kind === 'ok' ? 'ok' : ''}"></span>`;
    log.appendChild(line);
    const target = line.lastElementChild!;
    if (kind === '$ ') {
      for (const ch of text) { if (skipped) break; target.textContent += ch; await sleep(14); }
      target.textContent = text;
      await sleep(160);
    } else {
      target.textContent = text;
      await sleep(150 + Math.random() * 120);
    }
  }
  if (!skipped) await sleep(350);
  finish();
}
