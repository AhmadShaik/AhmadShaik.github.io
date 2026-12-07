import { esc, sleep, reducedMotion } from '../util';

type Val = string | number | boolean | null;
interface Field { path: string; value: Val; conf: number; span?: string; note?: string }
interface Doc {
  id: string;
  label: string;
  docType: string;
  schema: string;
  html: string;
  fields: Field[];
  checks: { text: string; kind: 'ok' | 'warn' }[];
}

// All documents are synthetic and deliberately generic. No real companies, and nothing from my product domains.
const DOCS: Doc[] = [
  {
    id: 'invoice',
    label: 'Invoice',
    docType: 'invoice',
    schema: 'invoice.v4 (header + line items)',
    html: `
      <h5>Tax Invoice</h5>
      <div class="docmeta">Example Services Pvt. Ltd. · 4th Floor, Example Tower · GSTIN 00AAAAA0000A0Z0</div>
      <p><b>Invoice no.:</b> <span class="span" data-s="n">INV/26-27/0412</span> &nbsp; <b>Date:</b> <span class="span" data-s="d">03/11/26</span><br/>
      <b>Bill to:</b> <span class="span" data-s="b">Demo Buyer Co.</span> &nbsp; <b>Due:</b> <span class="span" data-s="du">Net 30</span></p>
      <table>
        <tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
        <tr><td>Cloud hosting — monthly</td><td>1</td><td>42,000.00</td><td><span class="span" data-s="l0">42,000.00</span></td></tr>
        <tr><td>Support hours</td><td>12</td><td>2,500.00</td><td><span class="span" data-s="l1">30,000.00</span></td></tr>
        <tr><td>Onboarding (one-time)</td><td>1</td><td>15,000.00</td><td><span class="span" data-s="l2">15,000.00</span></td></tr>
      </table>
      <p><b>Subtotal:</b> <span class="span" data-s="st">87,000.00</span> &nbsp; <b>GST 18%:</b> <span class="span" data-s="tx">15,660.00</span><br/>
      <b>Total (INR):</b> <span class="span" data-s="t">1,02,660.00</span></p>`,
    fields: [
      { path: 'invoice_number', value: 'INV/26-27/0412', conf: 0.99, span: 'n' },
      { path: 'invoice_date', value: '2026-11-03', conf: 0.74, span: 'd', note: 'ambiguous DD/MM vs MM/DD → resolved via fiscal-year prefix 26-27' },
      { path: 'buyer', value: 'Demo Buyer Co.', conf: 0.98, span: 'b' },
      { path: 'payment_terms_days', value: 30, conf: 0.96, span: 'du' },
      { path: 'lines[0].amount', value: 42000, conf: 0.99, span: 'l0' },
      { path: 'lines[1].amount', value: 30000, conf: 0.98, span: 'l1' },
      { path: 'lines[2].amount', value: 15000, conf: 0.98, span: 'l2' },
      { path: 'subtotal', value: 87000, conf: 0.99, span: 'st' },
      { path: 'tax.amount', value: 15660, conf: 0.97, span: 'tx' },
      { path: 'total', value: 102660, conf: 0.99, span: 't', note: 'Indian digit grouping 1,02,660 normalised' },
    ],
    checks: [
      { text: 'line items sum to subtotal (87,000) ✓', kind: 'ok' },
      { text: 'subtotal + 18% tax = total ✓', kind: 'ok' },
      { text: 'invoice_date confidence 0.74 < 0.80 → routed to human review', kind: 'warn' },
    ],
  },
  {
    id: 'inspection',
    label: 'Inspection report',
    docType: 'equipment_inspection_report',
    schema: 'inspection.v2 (readings + findings)',
    html: `
      <h5>Equipment Inspection Report</h5>
      <div class="docmeta">Demo Plant · Maintenance Department · Form MNT-07</div>
      <p><b>Asset:</b> <span class="span" data-s="a">Air compressor AC-03</span> &nbsp; <b>Inspected:</b> <span class="span" data-s="d">14 Oct 2026</span><br/>
      <b>Inspector:</b> Shift engineer — signature on file</p>
      <table>
        <tr><th>Check</th><th>Limit</th><th>Reading</th></tr>
        <tr><td>Discharge pressure</td><td>≤ 8.5 bar</td><td><span class="span" data-s="p">7.9 bar</span></td></tr>
        <tr><td>Motor temperature</td><td>≤ 85 °C</td><td><span class="span" data-s="t">176 °F</span></td></tr>
        <tr><td>Vibration (RMS)</td><td>≤ 4.5 mm/s</td><td><span class="span" data-s="v">5.2 mm/s</span></td></tr>
        <tr><td>Oil level</td><td>min–max</td><td><span class="span" data-s="o">OK</span></td></tr>
        <tr><td>Noise</td><td>≤ 85 dB</td><td><span class="span" data-s="n">not measured</span></td></tr>
      </table>
      <p>Remarks: <span class="span" data-s="r">Bearing noise observed, recommend follow-up within 2 weeks.</span></p>`,
    fields: [
      { path: 'asset_id', value: 'AC-03', conf: 0.99, span: 'a' },
      { path: 'asset_type', value: 'air compressor', conf: 0.97, span: 'a' },
      { path: 'inspection_date', value: '2026-10-14', conf: 0.99, span: 'd' },
      { path: 'readings.pressure_bar', value: 7.9, conf: 0.98, span: 'p' },
      { path: 'readings.motor_temp_c', value: 80, conf: 0.93, span: 't', note: 'unit normalised °F → °C' },
      { path: 'readings.vibration_mm_s', value: 5.2, conf: 0.97, span: 'v' },
      { path: 'readings.oil_level_ok', value: true, conf: 0.95, span: 'o' },
      { path: 'readings.noise_db', value: null, conf: 0.99, span: 'n', note: 'explicit "not measured" → null, not hallucinated' },
      { path: 'follow_up_days', value: 14, conf: 0.9, span: 'r' },
    ],
    checks: [
      { text: 'vibration 5.2 > 4.5 mm/s limit → finding raised', kind: 'warn' },
      { text: 'missing value handled explicitly (noise_db = null)', kind: 'ok' },
      { text: 'units normalised: 1 field converted', kind: 'ok' },
    ],
  },
  {
    id: 'agreement',
    label: 'Service agreement',
    docType: 'service_agreement',
    schema: 'agreement.terms.v3 (key obligations)',
    html: `
      <h5>Service Agreement — Excerpt</h5>
      <div class="docmeta">Between Demo Client ("Client") and Example Services Pvt. Ltd. ("Provider")</div>
      <p><b>3.1 Fees.</b> Client shall pay invoices <span class="span" data-s="pt">within thirty (30) days of receipt</span>. Late amounts accrue interest at <span class="span" data-s="li">1% per month</span>.</p>
      <p><b>4.2 Service levels.</b> Provider shall maintain <span class="span" data-s="up">99.5% monthly availability</span>. Each 0.5% shortfall earns a <span class="span" data-s="sc">5% service credit</span>.</p>
      <p><b>9.1 Liability.</b> Each party's total liability is capped at <span class="span" data-s="lc">the fees paid in the preceding twelve (12) months</span>.</p>
      <p><b>11.1 Term.</b> This Agreement shall <span class="span" data-s="ar">renew automatically for successive one-year terms</span> unless either party gives <span class="span" data-s="tn">sixty (60) days'</span> notice.</p>`,
    fields: [
      { path: 'payment.terms_days', value: 30, conf: 0.99, span: 'pt' },
      { path: 'payment.late_interest_pct_month', value: 1, conf: 0.97, span: 'li' },
      { path: 'sla.availability_pct', value: 99.5, conf: 0.98, span: 'up' },
      { path: 'sla.credit_pct_per_step', value: 5, conf: 0.94, span: 'sc' },
      { path: 'liability.cap', value: '12 months of fees', conf: 0.95, span: 'lc' },
      { path: 'term.auto_renew_months', value: 12, conf: 0.97, span: 'ar' },
      { path: 'term.notice_days', value: 60, conf: 0.96, span: 'tn' },
    ],
    checks: [
      { text: 'obligation tracked: renewal notice due 60 days before term end', kind: 'warn' },
      { text: 'every value linked to its source clause', kind: 'ok' },
      { text: 'SLA credits ready to compare against monitoring data', kind: 'ok' },
    ],
  },
];

function setPath(obj: Record<string, unknown>, path: string, v: Val) {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let o: any = obj;
  parts.forEach((p, i) => {
    const last = i === parts.length - 1;
    const nextIsIdx = !last && /^\d+$/.test(parts[i + 1]);
    if (last) o[p] = v;
    else o = o[p] ??= nextIsIdx ? [] : {};
  });
}

function render(obj: unknown, conf: Map<string, number>, docType: string): string {
  const lines: string[] = [];
  const pad = (n: number) => '  '.repeat(n);
  const fmtVal = (v: unknown) =>
    v === null ? '<span class="n">null</span>'
    : typeof v === 'number' || typeof v === 'boolean' ? `<span class="n">${v}</span>`
    : `<span class="s">"${esc(String(v))}"</span>`;
  const walk = (v: unknown, path: string, depth: number, key: string | null, comma: boolean) => {
    const k = key != null ? `<span class="k">"${esc(key)}"</span>: ` : '';
    if (v && typeof v === 'object') {
      const isArr = Array.isArray(v);
      lines.push(`${pad(depth)}${k}${isArr ? '[' : '{'}`);
      const entries = Object.entries(v as object);
      entries.forEach(([ck, cv], i) => {
        const cp = isArr ? `${path}[${ck}]` : path ? `${path}.${ck}` : ck;
        walk(cv, cp, depth + 1, isArr ? null : ck, i < entries.length - 1);
      });
      lines.push(`${pad(depth)}${isArr ? ']' : '}'}${comma ? ',' : ''}`);
    } else {
      const c = conf.get(path);
      const meter = c != null ? ` <span class="conf${c < 0.8 ? ' lo' : ''}"><i style="width:${c * 100}%"></i></span> <span class="c">${c.toFixed(2)}</span>` : '';
      lines.push(`${pad(depth)}${k}${fmtVal(v)}${comma ? ',' : ''}${meter}`);
    }
  };
  walk({ document_type: docType, ...(obj as object) }, '', 0, null, false);
  return lines.join('\n');
}

export function initExtract(root: HTMLElement) {
  root.innerHTML = `
    <div class="lab-intro">
      <p>The pattern behind my document-AI work, in ten seconds. An agent classifies the document, loads the right extraction schema, pulls each field
      with a confidence score, normalises units, validates against business rules, and flags what a human should look at.
      <br/><span class="mono" style="font-size:12px;color:var(--dim)">Replay of a representative pipeline on synthetic documents.</span></p>
      <div class="lab-controls">
        <div class="ex-docsel">${DOCS.map((d, i) => `<button class="btn ghost small" type="button" data-doc="${i}" aria-pressed="${i === 0}">${d.label}</button>`).join('')}</div>
        <button class="btn primary small" type="button" id="ex-run">▶ Extract</button>
      </div>
    </div>
    <div class="ex-grid">
      <div class="ex-doc" id="ex-doc"></div>
      <div class="ex-right">
        <div class="ex-trace" id="ex-trace"><span class="c">agent idle. press ▶ Extract.</span></div>
        <pre class="ex-json" id="ex-json"></pre>
      </div>
    </div>`;

  const docEl = root.querySelector<HTMLElement>('#ex-doc')!;
  const trace = root.querySelector<HTMLElement>('#ex-trace')!;
  const json = root.querySelector<HTMLElement>('#ex-json')!;
  const runBtn = root.querySelector<HTMLButtonElement>('#ex-run')!;
  let current = 0;
  let runId = 0;

  const load = (i: number) => {
    runId++;
    current = i;
    docEl.innerHTML = DOCS[i].html + '<div class="ex-scan"></div>';
    json.innerHTML = '<span class="c">// structured output will stream here</span>';
    trace.innerHTML = '<span class="c">agent idle. press ▶ Extract.</span>';
    root.querySelectorAll<HTMLButtonElement>('[data-doc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.doc === String(i))));
    runBtn.disabled = false;
  };

  const log = (html: string) => {
    trace.insertAdjacentHTML('beforeend', `<div>${html}</div>`);
    trace.scrollTop = trace.scrollHeight;
  };

  async function run() {
    const id = ++runId;
    const fast = reducedMotion();
    const wait = (ms: number) => (fast ? Promise.resolve() : sleep(ms));
    const alive = () => id === runId;
    const d = DOCS[current];
    runBtn.disabled = true;
    trace.innerHTML = '';
    docEl.querySelectorAll('.span').forEach((s) => s.classList.remove('hit', 'done'));
    const scan = docEl.querySelector('.ex-scan')!;
    scan.classList.remove('run'); void (scan as HTMLElement).offsetWidth; scan.classList.add('run');

    log(`<span class="t-tool">tool</span> load_document(pages=1) → layout: text + 1 table`);
    await wait(500); if (!alive()) return;
    log(`<span class="t-tool">tool</span> classify() → <span class="t-ok">${d.docType}</span> (p=0.98)`);
    await wait(400); if (!alive()) return;
    log(`<span class="t-tool">tool</span> load_schema() → ${d.schema}`);
    await wait(400); if (!alive()) return;
    log(`<span class="t-tool">llm</span> extract(schema, doc) · local LLM · streaming…`);

    const obj: Record<string, unknown> = {};
    const conf = new Map<string, number>();
    for (const f of d.fields) {
      if (!alive()) return;
      const span = f.span ? docEl.querySelector(`[data-s="${f.span}"]`) : null;
      span?.classList.add('hit');
      setPath(obj, f.path, f.value);
      conf.set(f.path, f.conf);
      json.innerHTML = render(obj, conf, d.docType);
      json.scrollTop = json.scrollHeight;
      if (f.note) log(`<span class="${f.conf < 0.8 ? 't-warn' : 't-ok'}">note</span> ${esc(f.path)}: ${esc(f.note)}`);
      await wait(260);
      span?.classList.remove('hit');
      span?.classList.add('done');
    }
    if (!alive()) return;
    log(`<span class="t-tool">tool</span> validate(rules) …`);
    await wait(450);
    for (const c of d.checks) {
      if (!alive()) return;
      log(`<span class="${c.kind === 'ok' ? 't-ok' : 't-warn'}">${c.kind === 'ok' ? '✓' : '⚑'}</span> ${esc(c.text)}`);
      await wait(320);
    }
    const avg = d.fields.reduce((a, f) => a + f.conf, 0) / d.fields.length;
    log(`<span class="t-ok">done</span> ${d.fields.length} fields · mean confidence ${avg.toFixed(2)}`);
    runBtn.disabled = false;
  }

  root.querySelectorAll<HTMLButtonElement>('[data-doc]').forEach((b) => b.addEventListener('click', () => load(Number(b.dataset.doc))));
  runBtn.addEventListener('click', run);
  load(0);
}
