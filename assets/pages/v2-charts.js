/* V2 unit charts: honeycomb allocation and dot-matrix time series. Shared by V2 Home and Portfolio. */
(function () {
  const N = window.Novra;

  // Honeycomb: every cell is a share of the total, grouped into wedges by category
  function hexChart(parts, seed) {
    const cols = 24, rows = 13, r = 10, w = Math.sqrt(3) * r, rowH = 1.5 * r;
    const W = cols * w + w / 2, H = (rows - 1) * rowH + 2 * r, cx = W / 2, cy = H / 2;
    const rnd = N.rng(seed || 'hex'), cells = [];
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const x = col * w + (row % 2 ? w : w / 2), y = r + row * rowH;
      const d = ((x - cx) / (W * 0.34)) ** 2 + ((y - cy) / (H * 0.44)) ** 2 + (rnd() - 0.5) * 0.3;
      cells.push({ x, y, inside: d < 1, a: Math.atan2(y - cy, x - cx) });
    }
    const inside = cells.filter(c => c.inside).sort((p, q) => p.a - q.a);
    const total = parts.reduce((s, p) => s + p.value, 0) || 1;
    let i = 0;
    parts.forEach(p => { const n = Math.round(p.value / total * inside.length); for (let k = 0; k < n && i < inside.length; k++) inside[i++].fill = p.color; });
    while (i < inside.length) inside[i++].fill = parts[parts.length - 1].color;
    const hex = (x, y) => Array.from({ length: 6 }, (_, k) => { const t = (60 * k - 30) * Math.PI / 180; return `${(x + r * 0.9 * Math.cos(t)).toFixed(1)},${(y + r * 0.9 * Math.sin(t)).toFixed(1)}`; }).join(' ');
    return `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="Allocation unit chart">${cells.map(c => `<polygon points="${hex(c.x, c.y)}" fill="${c.fill || 'var(--cat-empty)'}"/>`).join('')}</svg>`;
  }

  // Dot matrix: one column per period, filled dots up to the value
  function dotChart(data, opts) {
    const o = opts || {}, rows = o.rows || 16, gap = 9, left = 52, top = 6;
    const n = data.length, W = left + n * gap, H = top + rows * gap + 4;
    const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
    const lo = min - span * 0.6, hi = max + span * 0.1;
    const level = v => Math.max(1, Math.round((v - lo) / (hi - lo) * rows));
    let dots = '';
    data.forEach((v, i) => {
      const f = level(v), x = left + i * gap + gap / 2;
      for (let k = 0; k < rows; k++) {
        const y = top + (rows - 1 - k) * gap + gap / 2;
        dots += `<circle cx="${x}" cy="${y}" r="3.2" fill="${k < f ? (o.color || 'var(--cat-3)') : 'var(--cat-empty)'}"/>`;
      }
    });
    const ticks = [0, 1, 2, 3].map(t => { const v = lo + (hi - lo) * (t / 3); const y = top + rows * gap - (t / 3) * rows * gap; return `<text x="${left - 10}" y="${Math.min(H - 2, Math.max(10, y))}" text-anchor="end" class="chart-axis">${N.fmt.compact(v)}</text>`; }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || 'Value over time'}">${ticks}${dots}</svg>`;
  }

  window.NovraV2 = { hexChart, dotChart };
})();
