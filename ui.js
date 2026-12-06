const $ = id => document.getElementById(id);
let data = null;

function setData(d) {
  data = d;
  const tEnd = d.t[d.t.length - 1], ymax = Math.max(...d.y);
  $('r').min = 0.1 / tEnd; $('r').max = 20 / tEnd; $('r').step = 0.1 / tEnd / 200;
  $('K').min = ymax; $('K').max = ymax * 20; $('K').step = ymax / 200;
  $('r').value = 3 / tEnd; $('K').value = ymax * 1.5;
  $('h').value = 1;
  update();
}

function update() {
  if (!data) return;
  const r = +$('r').value, K = +$('K').value, h = Math.max(+$('h').value || 1, 1e-3);
  $('rv').textContent = r.toPrecision(4); $('Kv').textContent = K.toPrecision(5);
  const tEnd = data.t[data.t.length - 1], P0 = data.y[0];
  const rk = simulate('rk4', r, K, P0, tEnd, h), eu = simulate('euler', r, K, P0, tEnd, h);
  const eR = rmse('rk4', r, K, data, h), eE = rmse('euler', r, K, data, h);
  $('rmse').textContent = eR.toFixed(4); $('rmseE').textContent = eE.toFixed(4);
  const tHalf = P0 < K / 2 ? Math.log((K - P0) / P0) / r : null;
  $('interp').innerHTML =
    `Laju pertumbuhan intrinsik <b>r = ${r.toPrecision(4)}</b> per satuan waktu: pada tahap awal nilai berlipat dua tiap <b>${(Math.LN2 / r).toFixed(2)}</b> satuan waktu (ln2/r). ` +
    `Daya dukung <b>K = ${K.toPrecision(5)}</b>: batas jenuh yang didekati kurva. ` +
    (tHalf !== null ? `Titik belok (pertumbuhan tercepat, P = K/2 = ${(K / 2).toPrecision(4)}) terjadi pada t ≈ <b>${(tHalf + data.x0).toFixed(1)}</b>. ` : '') +
    `P(0) = ${P0} dikunci ke data pertama.`;
  draw(rk, eu, $('euler').checked);
}

function draw(rk, eu, showEuler) {
  const c = $('chart'), dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
  c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const m = { l: 56, r: 16, t: 16, b: 40 };
  const tEnd = data.t[data.t.length - 1];
  const ys = data.y.concat(rk.y, showEuler ? eu.y : []).filter(v => isFinite(v));
  const yMax = Math.min(Math.max(...ys), Math.max(...data.y) * 3) * 1.05, yMin = Math.min(0, ...data.y);
  const X = t => m.l + t / tEnd * (W - m.l - m.r), Y = v => H - m.b - (v - yMin) / (yMax - yMin) * (H - m.t - m.b);
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue('--ink'), mute = css.getPropertyValue('--mute'), a1 = css.getPropertyValue('--a1'), a2 = css.getPropertyValue('--a2');
  g.font = '12px system-ui'; g.lineWidth = 1; g.strokeStyle = mute; g.fillStyle = mute;
  for (let i = 0; i <= 5; i++) {
    const v = yMin + (yMax - yMin) * i / 5, t = tEnd * i / 5;
    g.globalAlpha = .25; g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(W - m.r, Y(v)); g.stroke(); g.globalAlpha = 1;
    g.textAlign = 'right'; g.fillText(v.toPrecision(3), m.l - 6, Y(v) + 4);
    g.textAlign = 'center'; g.fillText((t + data.x0).toFixed(0), X(t), H - m.b + 16);
  }
  g.fillStyle = ink; g.textAlign = 'center'; g.fillText(data.xl, (W + m.l) / 2, H - 6);
  const line = (s, col, dash) => {
    g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(dash); g.beginPath();
    let on = false;
    s.t.forEach((t, i) => { if (!isFinite(s.y[i]) || s.y[i] > yMax * 1.5) { on = false; return; } on ? g.lineTo(X(t), Y(s.y[i])) : g.moveTo(X(t), Y(s.y[i])); on = true; });
    g.stroke(); g.setLineDash([]);
  };
  if (showEuler) line(eu, a2, [6, 4]);
  line(rk, a1, []);
  g.fillStyle = ink; data.t.forEach((t, i) => { g.beginPath(); g.arc(X(t), Y(data.y[i]), 3.5, 0, 7); g.fill(); });
}

['r', 'K', 'h', 'euler'].forEach(id => $(id).addEventListener('input', update));
$('tune').onclick = () => {
  const h = Math.max(+$('h').value || 1, 1e-3), b = autoTune(data, h);
  $('r').value = b.r; $('K').value = b.K; update();
};
$('file').onchange = async e => {
  try { setData(parseCSV(await e.target.files[0].text())); $('err').textContent = ''; }
  catch (x) { $('err').textContent = x.message; }
};
$('reset').onclick = () => fetch('data/us_population.csv').then(r => r.text()).then(t => setData(parseCSV(t)));
window.addEventListener('resize', update);
$('reset').click();
