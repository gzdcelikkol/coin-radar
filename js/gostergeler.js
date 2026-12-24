// Bütün göstergeler. Hem telefondaki sayfa hem Mac'teki ölçüm bu dosyayı kullanır.
// Mum dizisi: {t: açılış zamanı, o, h, l, c, v: USDT hacmi, a: alıcıların hacmi}. Yalnızca kapanmış mumlar verilmeli.
export const SAAT = 3600000;
const dizi = (n) => new Float64Array(n).fill(NaN);
const esle = (n, f) => { const y = dizi(n); for (let i = 0; i < n; i++) y[i] = f(i); return y; };

// Üstel ortalama. Baştaki boş değerleri atlar, ilk dolu değerden başlar.
function ustel(x, k) {
  const y = dizi(x.length); let s = NaN;
  for (let i = 0; i < x.length; i++) { if (!Number.isNaN(x[i])) s = Number.isNaN(s) ? x[i] : s + k * (x[i] - s); y[i] = s; }
  return y;
}
const ema = (x, n) => ustel(x, 2 / (n + 1));
const rma = (x, n) => ustel(x, 1 / n);
function pencere(x, n, f) { const y = dizi(x.length); for (let i = n - 1; i < x.length; i++) y[i] = f(x, i - n + 1, i); return y; }
const toplam = (x, n) => pencere(x, n, (x, a, b) => { let s = 0; for (let i = a; i <= b; i++) s += x[i]; return s; });
const ort = (x, n) => { const y = toplam(x, n); for (let i = 0; i < y.length; i++) y[i] /= n; return y; };
const enCok = (x, n) => pencere(x, n, (x, a, b) => { let s = -Infinity; for (let i = a; i <= b; i++) { if (Number.isNaN(x[i])) return NaN; if (x[i] > s) s = x[i]; } return s; });
const enAz = (x, n) => pencere(x, n, (x, a, b) => { let s = Infinity; for (let i = a; i <= b; i++) { if (Number.isNaN(x[i])) return NaN; if (x[i] < s) s = x[i]; } return s; });
const otele = (x, n) => esle(x.length, (i) => (i >= n ? x[i - n] : NaN));

export function hesapla({ o, h, l, c, v, a }) {
  const n = c.length, s = {}, fark = (x, k = 1) => esle(n, (i) => (i >= k ? x[i] - x[i - k] : NaN));
  const atr = rma(esle(n, (i) => (i ? Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])) : h[i] - l[i])), 14);
  s.atr = atr; s.atrp = esle(n, (i) => atr[i] / c[i]);

  const e12 = ema(c, 12), e26 = ema(c, 26), mc = esle(n, (i) => e12[i] - e26[i]), ms = ema(mc, 9), hi = esle(n, (i) => mc[i] - ms[i]), dh = fark(hi);
  s.macdCizgi = mc; s.macdSinyal = ms; s.macdFark = hi;
  s.macd = esle(n, (i) => mc[i] / atr[i]); s.hist = esle(n, (i) => hi[i] / atr[i]); s.dhist = esle(n, (i) => dh[i] / atr[i]);

  const orta = ort(c, 20), sd = pencere(c, 20, (x, p, q) => { let t = 0; for (let i = p; i <= q; i++) t += (x[i] - orta[q]) ** 2; return Math.sqrt(t / 20); });
  s.bbOrta = orta; s.bbUst = esle(n, (i) => orta[i] + 2 * sd[i]); s.bbAlt = esle(n, (i) => orta[i] - 2 * sd[i]);
  s.pb = esle(n, (i) => (c[i] - s.bbAlt[i]) / (4 * sd[i])); s.bw = esle(n, (i) => (4 * sd[i]) / orta[i]);
  const bwo = ort(s.bw, 100); s.bwr = esle(n, (i) => s.bw[i] / bwo[i]); s.sikisma = esle(n, (i) => (2 * sd[i]) / (1.5 * atr[i]));

  const d = fark(c), yu = rma(esle(n, (i) => (Number.isNaN(d[i]) ? NaN : Math.max(d[i], 0))), 14), as = rma(esle(n, (i) => (Number.isNaN(d[i]) ? NaN : Math.max(-d[i], 0))), 14);
  s.rsi = esle(n, (i) => 100 - 100 / (1 + yu[i] / as[i]));
  const ra = enAz(s.rsi, 14), rc = enCok(s.rsi, 14); s.stochrsi = esle(n, (i) => (s.rsi[i] - ra[i]) / (rc[i] - ra[i]));
  const la = enAz(l, 14), hc = enCok(h, 14); s.stoch = esle(n, (i) => (c[i] - la[i]) / (hc[i] - la[i])); s.stochd = ort(s.stoch, 3);
  const tp = esle(n, (i) => (h[i] + l[i] + c[i]) / 3), to = ort(tp, 20), ts = ort(esle(n, (i) => Math.abs(tp[i] - to[i])), 20);
  s.cci = esle(n, (i) => (tp[i] - to[i]) / (0.015 * ts[i]));

  const dy = fark(h), da = esle(n, (i) => (i ? l[i - 1] - l[i] : NaN));
  const py = rma(esle(n, (i) => (dy[i] > da[i] && dy[i] > 0 ? dy[i] : 0)), 14), pa = rma(esle(n, (i) => (da[i] > dy[i] && da[i] > 0 ? da[i] : 0)), 14);
  const diY = esle(n, (i) => (100 * py[i]) / atr[i]), diA = esle(n, (i) => (100 * pa[i]) / atr[i]);
  s.di = esle(n, (i) => diY[i] - diA[i]); s.adx = rma(esle(n, (i) => (100 * Math.abs(diY[i] - diA[i])) / (diY[i] + diA[i])), 14);

  const e20 = ema(c, 20), e50 = ema(c, 50), e200 = ema(c, 200);
  s.ort20 = e20; s.ort50 = e50; s.ort200 = e200;
  s.e20 = esle(n, (i) => (c[i] - e20[i]) / atr[i]); s.e50 = esle(n, (i) => (c[i] - e50[i]) / atr[i]); s.e200 = esle(n, (i) => (c[i] - e200[i]) / atr[i]); s.x50 = esle(n, (i) => (e50[i] - e200[i]) / atr[i]);

  const yari = (k) => { const x = enCok(h, k), y = enAz(l, k); return esle(n, (i) => (x[i] + y[i]) / 2); };
  const ten = yari(9), kij = yari(26); s.tenkan = ten; s.kijun = kij; s.tk = esle(n, (i) => (ten[i] - kij[i]) / atr[i]);
  s.bulutA = otele(esle(n, (i) => (ten[i] + kij[i]) / 2), 26); s.bulutB = otele(yari(52), 26);
  s.bulut = esle(n, (i) => (c[i] - ortDolu(s.bulutA[i], s.bulutB[i])) / atr[i]);
  const dc = enCok(h, 55), dl = enAz(l, 55); s.donUst = dc; s.donAlt = dl; s.don = esle(n, (i) => (c[i] - dl[i]) / (dc[i] - dl[i]));

  const v24 = toplam(v, 24); { const x = toplam(esle(n, (i) => Math.sign(Number.isNaN(d[i]) ? 0 : d[i]) * v[i]), 24); s.obv = esle(n, (i) => x[i] / v24[i]); }
  const td = fark(tp), mf = esle(n, (i) => tp[i] * v[i]), mp = toplam(esle(n, (i) => (td[i] > 0 ? mf[i] : 0)), 14), mt = toplam(mf, 14); s.mfi = esle(n, (i) => mp[i] / mt[i]);
  const cv = toplam(esle(n, (i) => (h[i] === l[i] ? 0 : ((c[i] - l[i] - (h[i] - c[i])) / (h[i] - l[i])) * v[i])), 20), v20 = toplam(v, 20); s.cmf = esle(n, (i) => cv[i] / v20[i]);
  const pv = toplam(mf, 24); s.vwapFiyat = esle(n, (i) => pv[i] / v24[i]); s.vwap = esle(n, (i) => (c[i] - s.vwapFiyat[i]) / atr[i]);
  s.hacim = esle(n, (i) => v[i] / (v20[i] / 20)); s.alici = esle(n, (i) => (v[i] ? a[i] / v[i] : NaN)); { const x = toplam(a, 24); s.alici24 = esle(n, (i) => x[i] / v24[i]); }
  s.govde = esle(n, (i) => (c[i] - o[i]) / atr[i]);
  for (const k of [1, 4, 12, 24, 72, 168]) s[`r${k}`] = esle(n, (i) => (i >= k ? c[i] / c[i - k] - 1 : NaN));
  return s;
}
const ortDolu = (x, y) => (Number.isNaN(x) ? y : Number.isNaN(y) ? x : (x + y) / 2);

// Saatlik mumları daha uzun mumlara çevirir. Son saati eksik olan mum atılır.
export function birlestir(m, saat) {
  const y = { t: [], o: [], h: [], l: [], c: [], v: [], a: [], son: [] }; let g = null, k = -1;
  for (let i = 0; i < m.t.length; i++) {
    const b = Math.floor(m.t[i] / (saat * SAAT));
    if (b !== g) { g = b; k++; y.t[k] = b * saat * SAAT; y.o[k] = m.o[i]; y.h[k] = m.h[i]; y.l[k] = m.l[i]; y.v[k] = 0; y.a[k] = 0; }
    y.h[k] = Math.max(y.h[k], m.h[i]); y.l[k] = Math.min(y.l[k], m.l[i]); y.c[k] = m.c[i]; y.v[k] += m.v[i]; y.a[k] += m.a[i]; y.son[k] = m.t[i];
  }
  const tut = y.son.map((t) => (t / SAAT + 1) % saat === 0);
  return Object.fromEntries(Object.entries(y).map(([ad, x]) => [ad, x.filter((_, i) => tut[i])]));
}
// t anında açılan saatlik mum kapandığında tamamlanmış olan son uzun mumun sırası, yoksa -1.
export function sonTamam(uzun, t) {
  let a = 0, b = uzun.son.length; while (a < b) { const o = (a + b) >> 1; if (uzun.son[o] <= t) a = o + 1; else b = o; } return a - 1;
}
