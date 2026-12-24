// Son 72 saatin mum grafiği; altında hacim, MACD ve RSI. Yükselen mum içi boş, düşen dolu: renk tek ipucu değil.
export const ADET = 72;
export const KATMANLAR = { sade: ["Sade", []], bollinger: ["Bollinger", [["Üst ve alt bant", 1], ["Orta", 2]]], ortalama: ["Ortalamalar", [["20", 1], ["50", 2], ["200", 3]]], ichimoku: ["Ichimoku", [["Kısa çizgi", 1], ["Uzun çizgi", 2], ["Bulut", 3]]] };
export function ciz(kutu, seri, katman, secili, fiyatYaz, yalnizFiyat = false) {
  const { m, s1: s, i } = seri, bas = Math.max(0, i - ADET + 1), n = i - bas + 1, W = kutu.clientWidth, H = kutu.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 3), g = kutu.getContext("2d");
  if (!W) return; kutu.width = W * dpr; kutu.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const st = getComputedStyle(document.documentElement), r = (a) => st.getPropertyValue("--" + a).trim(), R = { y: r("yukari"), a: r("asagi"), ci: r("cizgi"), i: r("ikincil"), m: r("murekkep"), 1: r("s1"), 2: r("s2"), 3: r("s3"), z: r("yuzey") };
  const sol = 16, sag = 66, en = (W - sol - sag) / n, x = (k) => sol + (k - bas + 0.5) * en, PANEL = [[8, yalnizFiyat ? H - 12 : H * 0.5], [H * 0.56, H * 0.66], [H * 0.72, H * 0.82], [H * 0.88, H - 6]];
  g.font = "12px system-ui, -apple-system, sans-serif"; g.textBaseline = "middle"; g.lineJoin = g.lineCap = "round";
  const uc = (...d) => { let a = Infinity, b = -Infinity; for (const y of d) for (let k = bas; k <= i; k++) { const v = y[k]; if (Number.isFinite(v)) { if (v < a) a = v; if (v > b) b = v; } } return [a, b]; };
  const olcek = ([a, b], [u, t], pay = 0.04) => { const f = (b - a) * pay || Math.abs(b) * 0.01 || 1; a -= f; b += f; return (v) => t - ((v - a) / (b - a)) * (t - u); };
  const cizgi = (d, y, renk, w = 2) => { g.strokeStyle = renk; g.lineWidth = w; g.beginPath(); let on = false; for (let k = bas; k <= i; k++) { if (!Number.isFinite(d[k])) { on = false; continue; } g[on ? "lineTo" : "moveTo"](x(k), y(d[k])); on = true; } g.stroke(); };
  const yatay = (y) => { g.strokeStyle = R.ci; g.lineWidth = 1; g.beginPath(); g.moveTo(sol, Math.round(y) + 0.5); g.lineTo(W - sag, Math.round(y) + 0.5); g.stroke(); }, yaz = (t, y) => { g.fillStyle = R.i; g.textAlign = "left"; g.fillText(t, W - sag + 6, y); }, ad = (t, p) => { g.fillStyle = R.i; g.textAlign = "left"; g.fillText(t, sol, p[0] - 8); };

  const ek = { sade: [], bollinger: [s.bbUst, s.bbAlt], ortalama: [s.ort20, s.ort50, s.ort200], ichimoku: [s.bulutA, s.bulutB, s.tenkan, s.kijun] }[katman], ar = uc(m.h, m.l, ...ek), y = olcek(ar, PANEL[0]);
  for (const o of [0.08, 0.36, 0.64, 0.92]) { const v = ar[0] + (ar[1] - ar[0]) * o; yatay(y(v)); yaz(fiyatYaz(v), y(v)); }
  if (katman === "ichimoku") { g.fillStyle = R[3]; g.globalAlpha = 0.18; g.beginPath(); let on = false; for (let k = bas; k <= i; k++) if (Number.isFinite(s.bulutA[k]) && Number.isFinite(s.bulutB[k])) { g[on ? "lineTo" : "moveTo"](x(k), y(s.bulutA[k])); on = true; } for (let k = i; k >= bas; k--) if (Number.isFinite(s.bulutA[k]) && Number.isFinite(s.bulutB[k])) g.lineTo(x(k), y(s.bulutB[k])); g.fill(); g.globalAlpha = 1; }
  const gen = Math.max(1, en * 0.76), mumCiz = (k, u, a, renk, bosluk) => { const h = Math.max(1, a - u); g.fillStyle = renk; g.fillRect(x(k) - gen / 2, u, gen, h); if (bosluk && gen > 2.4 && h > 2.4) { g.fillStyle = R.z; g.fillRect(x(k) - gen / 2 + 0.8, u + 0.8, gen - 1.6, h - 1.6); } };
  for (let k = bas; k <= i; k++) { const yu = m.c[k] >= m.o[k], renk = yu ? R.y : R.a; g.fillStyle = renk; g.fillRect(x(k) - 0.5, y(m.h[k]), 1, Math.max(1, y(m.l[k]) - y(m.h[k]))); mumCiz(k, y(Math.max(m.o[k], m.c[k])), y(Math.min(m.o[k], m.c[k])), renk, yu); }
  if (katman === "bollinger") { cizgi(s.bbUst, y, R[1]); cizgi(s.bbAlt, y, R[1]); cizgi(s.bbOrta, y, R[2], 1.5); } if (katman === "ortalama") { cizgi(s.ort20, y, R[1]); cizgi(s.ort50, y, R[2]); cizgi(s.ort200, y, R[3]); } if (katman === "ichimoku") { cizgi(s.tenkan, y, R[1]); cizgi(s.kijun, y, R[2]); }

  if (!yalnizFiyat) altBolumler();
  if (secili !== null) { g.strokeStyle = R.m; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(x(secili)) + 0.5, 4); g.lineTo(Math.round(x(secili)) + 0.5, H - 4); g.stroke(); }
  function altBolumler() {
  const hv = olcek([0, uc(m.v)[1]], PANEL[1], 0); for (let k = bas; k <= i; k++) { g.fillStyle = m.c[k] >= m.o[k] ? R.y : R.a; g.fillRect(x(k) - gen / 2, hv(m.v[k]), gen, PANEL[1][1] - hv(m.v[k])); } yatay(PANEL[1][1]); ad("Hacim", PANEL[1]);
  const mu = Math.max(...uc(s.macdCizgi, s.macdSinyal, s.macdFark).map(Math.abs)), my = olcek([-mu, mu], PANEL[2]); yatay(my(0)); for (let k = bas; k <= i; k++) { const v = s.macdFark[k]; if (!Number.isFinite(v)) continue; g.fillStyle = v >= 0 ? R.y : R.a; g.globalAlpha = 0.55; g.fillRect(x(k) - gen / 2, Math.min(my(0), my(v)), gen, Math.abs(my(v) - my(0))); g.globalAlpha = 1; } cizgi(s.macdCizgi, my, R[1], 1.5); cizgi(s.macdSinyal, my, R[2], 1.5); ad("MACD ve sinyal çizgisi", PANEL[2]);
  const ry = olcek([0, 100], PANEL[3], 0); yatay(ry(70)); yatay(ry(30)); cizgi(s.rsi, ry, R[1], 1.5); yaz("70", ry(70)); yaz("30", ry(30)); ad("RSI", PANEL[3]);
  }
}
export const bul = (kutu, seri, px) => { const bas = Math.max(0, seri.i - ADET + 1), n = seri.i - bas + 1; return Math.min(seri.i, Math.max(bas, bas + Math.floor(((px - 16) / (kutu.clientWidth - 82)) * n))); };
