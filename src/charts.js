// Tiny dependency-free SVG charts.
const W = 340, H = 190, PL = 38, PR = 12, PT = 14, PB = 28;
const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('he-IL');
const dShort = (t) => new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });

function niceTicks(min, max, count = 4) {
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) || step0;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return { lo, hi, ticks };
}

export function lineChart(points, { unit = '' } = {}) {
  if (!points.length) return '';
  const ys = points.map((p) => p.y);
  const { lo, hi, ticks } = niceTicks(Math.min(...ys) * 0.95, Math.max(...ys) * 1.03);
  const x0 = points[0].x, x1 = points[points.length - 1].x;
  const sx = (x) => (x1 === x0 ? PL + (W - PL - PR) / 2 : PL + ((x - x0) / (x1 - x0)) * (W - PL - PR));
  const sy = (y) => PT + (1 - (y - lo) / (hi - lo || 1)) * (H - PT - PB);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const area = `${line}L${sx(x1).toFixed(1)},${H - PB}L${sx(x0).toFixed(1)},${H - PB}Z`;
  const best = Math.max(...ys);
  const labelIdx = points.length <= 3 ? points.map((_, i) => i) : [0, Math.floor((points.length - 1) / 2), points.length - 1];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="גרף התקדמות">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primary)" stop-opacity=".55"/><stop offset="1" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map((t) => `<line x1="${PL}" x2="${W - PR}" y1="${sy(t)}" y2="${sy(t)}" class="grid"/><text x="${PL - 6}" y="${sy(t) + 4}" class="ax" text-anchor="end">${fmt(t)}</text>`).join('')}
    <path d="${area}" fill="url(#lg)"/>
    <path d="${line}" fill="none" stroke="var(--primary-dark)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.map((p) => p.manual
      ? `<rect x="${sx(p.x) - 4.5}" y="${sy(p.y) - 4.5}" width="9" height="9" rx="1.5" transform="rotate(45 ${sx(p.x)} ${sy(p.y)})" class="dot rec ${p.y === best ? 'best' : ''}"><title>תיעוד ${dShort(p.x)}: ${fmt(p.y)} ${unit}</title></rect>`
      : `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="${p.y === best ? 5 : 3.5}" class="${p.y === best ? 'dot best' : 'dot'}"><title>${dShort(p.x)}: ${fmt(p.y)} ${unit}</title></circle>`).join('')}
    ${labelIdx.map((i) => `<text x="${sx(points[i].x)}" y="${H - 8}" class="ax" text-anchor="middle">${dShort(points[i].x)}</text>`).join('')}
  </svg>`;
}

export function barChart(items) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const { hi, ticks } = niceTicks(0, max, 3);
  const n = items.length, bw = (W - PL - PR) / n;
  const sy = (y) => PT + (1 - y / (hi || 1)) * (H - PT - PB);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="גרף עמודות">
    ${ticks.map((t) => `<line x1="${PL}" x2="${W - PR}" y1="${sy(t)}" y2="${sy(t)}" class="grid"/><text x="${PL - 6}" y="${sy(t) + 4}" class="ax" text-anchor="end">${t >= 1000 ? fmt(t / 1000) + 'K' : fmt(t)}</text>`).join('')}
    ${items.map((it, i) => {
      const h = Math.max(0, H - PB - sy(it.value));
      const x = PL + i * bw + bw * 0.18;
      return `<rect x="${x}" y="${H - PB - h}" width="${bw * 0.64}" height="${h}" rx="4" class="${i === n - 1 ? 'bar cur' : 'bar'}"><title>${it.label}: ${fmt(it.value)}</title></rect>
      ${i % 2 === (n - 1) % 2 ? `<text x="${x + bw * 0.32}" y="${H - 8}" class="ax" text-anchor="middle">${it.label}</text>` : ''}`;
    }).join('')}
  </svg>`;
}
