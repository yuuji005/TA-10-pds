// Carlson (1913): https://archive.math.arizona.edu/dsl/byeast.htm
const T_DATA = Array.from({ length: 19 }, (_, i) => i);
const P_DATA = [9.6, 18.3, 29.0, 47.2, 71.1, 119.1, 174.6, 257.3, 350.7, 441.0,
  513.3, 559.7, 594.8, 629.4, 640.8, 651.1, 655.9, 659.6, 661.8];
const P0 = P_DATA[0];
const R_RANGE = [0.05, 1.5], K_RANGE = [500, 800];

const f = (p, r, K) => r * p * (1 - p / K); // dP/dt = r P (1 - P/K)

// RK4 manual: hasil = P pada t = 0, h, 2h, ... 18
function rk4(r, K, h) {
  const n = Math.round(18 / h);
  const out = [P0];
  let y = P0;
  for (let i = 0; i < n; i++) {
    const k1 = f(y, r, K);
    const k2 = f(y + (h * k1) / 2, r, K);
    const k3 = f(y + (h * k2) / 2, r, K);
    const k4 = f(y + h * k3, r, K);
    y += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
    out.push(y);
  }
  return out;
}

const atData = (sim, h) => T_DATA.map((_, i) => sim[i * Math.round(1 / h)]);

function rmse(r, K, h) {
  const s = atData(rk4(r, K, h), h);
  return Math.sqrt(s.reduce((a, v, i) => a + (v - P_DATA[i]) ** 2, 0) / s.length);
}

// Grid search yang makin menyempit (zoom): cukup untuk 2 parameter
function fit(h) {
  let [r0, r1] = R_RANGE, [k0, k1] = K_RANGE, best = [0, 0, Infinity];
  for (let it = 0; it < 7; it++) {
    for (let a = 0; a <= 20; a++) {
      for (let b = 0; b <= 20; b++) {
        const r = r0 + ((r1 - r0) * a) / 20, K = k0 + ((k1 - k0) * b) / 20;
        const e = rmse(r, K, h);
        if (e < best[2]) best = [r, K, e];
      }
    }
    const dr = (r1 - r0) * 0.15, dk = (k1 - k0) * 0.15;
    [r0, r1] = [Math.max(R_RANGE[0], best[0] - dr), Math.min(R_RANGE[1], best[0] + dr)];
    [k0, k1] = [Math.max(K_RANGE[0], best[1] - dk), Math.min(K_RANGE[1], best[1] + dk)];
  }
  return { r: best[0], K: best[1], rmse: best[2] };
}

if (typeof module !== "undefined") module.exports = { rk4, rmse, fit, atData, T_DATA, P_DATA, P0, R_RANGE, K_RANGE };
