// Inti numerik: RK4 manual untuk dP/dt = r*P*(1-P/K). Tanpa library.
const f = (P, r, K) => r * P * (1 - P / K);

function simulate(method, r, K, P0, tEnd, h) {
  const n = Math.round(tEnd / h), t = new Array(n + 1), y = new Array(n + 1);
  t[0] = 0; y[0] = P0;
  for (let i = 0; i < n; i++) {
    const P = y[i];
    if (method === 'euler') y[i + 1] = P + h * f(P, r, K);
    else {
      const k1 = f(P, r, K), k2 = f(P + h * k1 / 2, r, K),
            k3 = f(P + h * k2 / 2, r, K), k4 = f(P + h * k3, r, K);
      y[i + 1] = P + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
    }
    t[i + 1] = (i + 1) * h;
  }
  return { t, y };
}

// Interpolasi linear agar h bebas (tidak harus membagi interval data).
function sample(sim, tq) {
  return tq.map(x => {
    const i = Math.min(Math.floor(x / (sim.t[1] - sim.t[0])), sim.t.length - 2);
    const w = (x - sim.t[i]) / (sim.t[i + 1] - sim.t[i]);
    return sim.y[i] * (1 - w) + sim.y[i + 1] * w;
  });
}

function rmse(method, r, K, data, h) {
  const tEnd = data.t[data.t.length - 1];
  const yh = sample(simulate(method, r, K, data.y[0], tEnd, h), data.t);
  return Math.sqrt(yh.reduce((s, v, i) => s + (v - data.y[i]) ** 2, 0) / yh.length);
}

// Grid search kasar-ke-halus (3 putaran) di atas (r, K), minimasi RMSE RK4.
function autoTune(data, h) {
  const tEnd = data.t[data.t.length - 1], ymax = Math.max(...data.y);
  let r0 = 0.1 / tEnd, r1 = 20 / tEnd, K0 = ymax, K1 = ymax * 20;
  let best = { e: Infinity, r: r0, K: K0 };
  const N = 60;
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const r = r0 + (r1 - r0) * i / N, K = K0 + (K1 - K0) * j / N;
      const e = rmse('rk4', r, K, data, h);
      if (e < best.e) best = { e, r, K };
    }
    const dr = (r1 - r0) / N * 2, dK = (K1 - K0) / N * 2;
    r0 = Math.max(1e-9, best.r - dr); r1 = best.r + dr;
    K0 = Math.max(ymax, best.K - dK); K1 = best.K + dK;
  }
  return best;
}

function parseCSV(text) {
  const rows = text.trim().split(/\r?\n/).map(l => l.split(/[,;\t]/).map(s => s.trim()));
  const head = isNaN(parseFloat(rows[0][0])) ? rows.shift() : ['waktu', 'nilai'];
  const pts = rows.map(r => [parseFloat(r[0]), parseFloat(r[1])]).filter(p => p.every(isFinite));
  if (pts.length < 4) throw new Error('Minimal 4 baris numerik: kolom 1 = waktu, kolom 2 = nilai.');
  pts.sort((a, b) => a[0] - b[0]);
  return { x0: pts[0][0], t: pts.map(p => p[0] - pts[0][0]), y: pts.map(p => p[1]), xl: head[0], yl: head[1] };
}

if (typeof module !== 'undefined') module.exports = { simulate, rmse, autoTune, parseCSV };
