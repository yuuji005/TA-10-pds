# TA-10 — Pertumbuhan Logistik dengan RK4

- `ta10_rk4_logistik.ipynb` — notebook (RK4 manual, tuning, RMSE, plot)
- `index.html`, `app.js`, `ui.js` — web app statis (RK4 dalam JavaScript), deploy ke Vercel
- `data/us_population.csv` — populasi AS 1790–1990 (juta jiwa)

Hasil tuning: r ≈ 0.02802, K ≈ 308.15 juta, RMSE ≈ 6.128 juta.

Deploy: `npx vercel --prod` dari folder ini (framework preset: Other, tanpa build).
