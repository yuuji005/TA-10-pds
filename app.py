import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import streamlit as st
from scipy.optimize import minimize  # hanya optimasi, BUKAN scipy.integrate

# Carlson (1913): https://archive.math.arizona.edu/dsl/byeast.htm
T_DATA = np.arange(19, dtype=float)
P_DATA = np.array([9.6, 18.3, 29.0, 47.2, 71.1, 119.1, 174.6, 257.3, 350.7, 441.0,
                   513.3, 559.7, 594.8, 629.4, 640.8, 651.1, 655.9, 659.6, 661.8])
P0 = P_DATA[0]


def model_logistik(t, y, r, K):
    return np.array([r * y[0] * (1 - y[0] / K)])


def rk4_solver(f, y0, t0, t_end, h, *args):
    n = int(round((t_end - t0) / h))
    t = t0 + h * np.arange(n + 1)
    y = np.zeros((n + 1, len(y0)))
    y[0] = y0
    for i in range(n):
        k1 = f(t[i], y[i], *args)
        k2 = f(t[i] + h / 2, y[i] + h * k1 / 2, *args)
        k3 = f(t[i] + h / 2, y[i] + h * k2 / 2, *args)
        k4 = f(t[i] + h, y[i] + h * k3, *args)
        y[i + 1] = y[i] + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
    return t, y[:, 0]


def simulasi(r, K, h):
    return rk4_solver(model_logistik, [P0], 0, 18, h, r, K)


def rmse(r, K, h):
    _, P = simulasi(r, K, h)
    return float(np.sqrt(np.mean((P[:: int(round(1 / h))] - P_DATA) ** 2)))


def auto_fit():
    h = st.session_state.h
    hasil = minimize(lambda p: rmse(p[0], p[1], h),
                     x0=[st.session_state.r, st.session_state.K], method="Nelder-Mead")
    st.session_state.r = float(np.clip(hasil.x[0], 0.05, 1.5))
    st.session_state.K = float(np.clip(hasil.x[1], 500.0, 800.0))


st.set_page_config(page_title="Logistik RK4", layout="wide")
st.title("Simulasi Pertumbuhan Logistik Ragi: RK4")
st.caption("dP/dt = r P (1 - P/K), P(0) = 9.6. Data: Carlson (1913), 0-18 jam.")

st.session_state.setdefault("r", 0.30)
st.session_state.setdefault("K", 600.0)
st.session_state.setdefault("h", 0.1)

with st.sidebar:
    st.header("Parameter")
    st.slider("r (laju pertumbuhan, /jam)", 0.05, 1.5, step=0.005, key="r")
    st.slider("K (daya dukung)", 500.0, 800.0, step=0.5, key="K")
    st.select_slider("Step size h (jam)", options=[1.0, 0.5, 0.1, 0.05], key="h")
    st.button("Cari parameter otomatis (RMSE minimum)", on_click=auto_fit)

r, K, h = st.session_state.r, st.session_state.K, st.session_state.h
t_sim, P_sim = simulasi(r, K, h)
P_at_data = P_sim[:: int(round(1 / h))]
err = rmse(r, K, h)

c1, c2, c3, c4 = st.columns(4)
c1.metric("RMSE", f"{err:.2f}")
c2.metric("Waktu penggandaan awal", f"{np.log(2) / r:.2f} jam")
c3.metric("Populasi jenuh (K)", f"{K:.1f}")
c4.metric("Tumbuh tercepat (P=K/2)", f"t = {np.log((K - P0) / P0) / r:.2f} jam")

fig, ax = plt.subplots(1, 2, figsize=(13, 4.5))
ax[0].scatter(T_DATA, P_DATA, color="tab:red", label="Data asli", zorder=3)
ax[0].plot(t_sim, P_sim, color="tab:blue", label="Simulasi RK4")
ax[0].axhline(K, ls="--", color="gray", lw=0.8, label="K")
ax[0].set(xlabel="Waktu (jam)", ylabel="Jumlah ragi", title="Data vs Simulasi")
ax[0].legend(); ax[0].grid(alpha=0.3)
ax[1].bar(T_DATA, P_at_data - P_DATA)
ax[1].axhline(0, color="k", lw=0.8)
ax[1].set(xlabel="Waktu (jam)", ylabel="Residual (sim - data)", title="Analisis error")
st.pyplot(fig)

with st.expander("Tabel data vs simulasi"):
    st.dataframe(pd.DataFrame({"jam": T_DATA, "data": P_DATA,
                               "simulasi": P_at_data.round(2),
                               "residual": (P_at_data - P_DATA).round(2)}),
                 hide_index=True)
