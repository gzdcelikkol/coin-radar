// Her göstergenin şu anki durumunu tek cümleyle anlatır. Yalnızca olanı söyler, tahmin eklemez.
import { OYLAR, sureBul } from "./oylar.js"; import { yuzde, ondalik } from "./bicim.js";
const ort = (n) => (y, v, s, i, d) => `Fiyat ${d === "1s" ? `${n} saatlik` : d === "1g" ? `${n} günlük` : `4 saatlik mumların ${n}'lik`} ortalamasının ${y ? "üstünde" : "altında"}.`;
const CUMLE = {
  e20: ort(20), e50: ort(50), e200: ort(200),
  x50: (y) => `50 saatlik ortalama 200 saatliğin ${y ? "üstünde: uzun süreli yön yukarı" : "altında: uzun süreli yön aşağı"}.`,
  hist: (y) => `MACD kendi sinyal çizgisinin ${y ? "üstünde: hız yukarı yönde" : "altında: hız aşağı yönde"}.`,
  macd: (y) => `MACD sıfırın ${y ? "üstünde: kısa ortalama uzun ortalamadan yüksek" : "altında: kısa ortalama uzun ortalamadan düşük"}.`,
  di: (y) => `Yukarı hareketler aşağı hareketlerden ${y ? "güçlü" : "zayıf"}.`,
  tk: (y) => `Kısa Ichimoku çizgisi uzun çizginin ${y ? "üstünde" : "altında"}.`,
  bulut: (y, v, s, i) => { const u = Math.max(s.bulutA[i], s.bulutB[i]), a = Math.min(s.bulutA[i], s.bulutB[i]), c = s.kapanis?.[i]; return c > u ? "Fiyat bulutun üstünde." : c < a ? "Fiyat bulutun altında." : `Fiyat bulutun içinde, ${y ? "üst" : "alt"} yarısında.`; },
  don: (y, v) => `Fiyat son 55 saatin aralığında ${y ? "üst" : "alt"} yarıda. Dip %0, tepe %100 olsa şu an ${yuzde(v)}.`,
  rsi: (y, v) => `RSI ${ondalik(v, 0)}: ${v >= 70 ? "alımlar çok baskın, aşırı alım denen bölge" : v > 50 ? "alımlar satışlardan güçlü" : v > 30 ? "satışlar alımlardan güçlü" : "satışlar çok baskın, aşırı satım denen bölge"}.`,
  stochrsi: (y, v) => `RSI kendi son 14 değerinin ${v >= 0.8 ? "tepesine yakın" : y ? "üst yarısında" : v > 0.2 ? "alt yarısında" : "dibine yakın"}.`,
  stoch: (y, v) => `Fiyat son 14 saatin aralığında ${v >= 0.8 ? "tepeye yakın" : y ? "üst yarıda" : v > 0.2 ? "alt yarıda" : "dibe yakın"}.`,
  cci: (y, v) => `CCI ${ondalik(v, 0)}: fiyat son 20 saatin olağan yerinin ${Math.abs(v) >= 100 ? "çok " : ""}${y ? "üstünde" : "altında"}.`,
  pb: (y, v) => (v > 1 ? "Fiyat üst bandın dışına çıkmış." : v < 0 ? "Fiyat alt bandın dışına çıkmış." : `Fiyat bantların ${y ? "üst" : "alt"} yarısında.`),
  obv: (y) => `Son 24 saatte ${y ? "yükselen" : "düşen"} saatlerin hacmi daha büyük.`,
  mfi: (y, v) => `Son 14 saatte para ${y ? "girişi çıkıştan" : "çıkışı girişten"} fazla. Girişin payı ${yuzde(v)}.`,
  cmf: (y) => `Son 20 saatte kapanışlar mumların ${y ? "üst ucuna yakın: alıcılar" : "alt ucuna yakın: satıcılar"} ağır basmış.`,
  vwap: (y) => `Fiyat son 24 saatin hacme göre ortalamasının ${y ? "üstünde" : "altında"}.`,
  alici24: (y, v) => `Son 24 saatte işlemleri çoğunlukla ${y ? "alıcılar" : "satıcılar"} başlatmış. Alıcı payı ${yuzde(v, 1)}.`,
};
export function yorumla(c) {
  const { s1, s4, sg, i, j4, jg, m } = c.seri, gruplar = [4, 10, 24].map((sure) => ({ sure, satirlar: [] }));
  OYLAR.forEach((o, n) => {
    const [s, k] = o.dilim === "1s" ? [{ ...s1, kapanis: m.c }, i] : o.dilim === "4s" ? [s4, j4] : [sg, jg], v = s[o.kol][k];
    const ad = o.ad + (o.dilim === "4s" ? ", 4 saatlik grafik" : ""), satir = Number.isFinite(v) ? { id: o.id, ad, yukari: c.oylar[n] === 1, cumle: CUMLE[o.kol](c.oylar[n] === 1, v, s, k, o.dilim) } : { id: o.id, ad, yukari: null, cumle: "Bu saat için hesaplanamadı." };
    gruplar.find((g) => g.sure === sureBul(o)).satirlar.push(satir);
  });
  return gruplar;
}
// Yön bildirmeyen, bu yüzden oklara katılmayan bilgiler.
export function yonsuz(c, piyasa, { fonlama, acik } = {}) {
  const { s1, i } = c.seri, y = [], adx = s1.adx[i], sk = s1.sikisma[i], h = s1.hacim[i], ek = (ad, cumle) => y.push({ ad, cumle });
  if (Number.isFinite(adx)) ek("ADX", `Trend gücü ${ondalik(adx, 0)}: ${adx >= 40 ? "çok güçlü bir trend var" : adx >= 25 ? "belirgin bir trend var" : adx >= 20 ? "trend zayıf" : "belirgin trend yok"}. Yönünü söylemez.`);
  ek("ATR", `Fiyat saatte ortalama ${yuzde(c.atrOrani, 1)} oynuyor. Beklenen fiyat aralığı buradan hesaplanır.`);
  if (Number.isFinite(sk)) ek("Bant sıkışması", sk < 1 ? "Bollinger bantları daralmış, fiyat dar bir aralıkta." : "Bollinger bantları açık, fiyat geniş bir aralıkta.");
  if (Number.isFinite(h)) ek("Hacim", `Son saatin hacmi, son 20 saatin ortalamasının ${ondalik(h, 1)} katı.`);
  if (Number.isFinite(fonlama)) ek("Fonlama oranı", fonlama === 0 ? "Şu an sıfır." : `${yuzde(fonlama, 4)}: pozisyonu açık tutmak için ${fonlama > 0 ? "yükseliş tarafı düşüş tarafına" : "düşüş tarafı yükseliş tarafına"} ödüyor.`);
  if (acik) ek("Açık pozisyonlar", `Toplam ${acik.metin}.${Number.isFinite(acik.degisim) ? ` Son 24 saatte ${yuzde(acik.degisim, 1, true)}.` : ""}`);
  if (c.sembol !== "BTCUSDT" && Number.isFinite(piyasa?.btcDegisim) && Number.isFinite(c.degisim)) { const f = c.degisim - piyasa.btcDegisim; ek("BTC'ye göre", `Son 24 saatte BTC'den ${ondalik(Math.abs(f * 100), 1)} puan ${f >= 0 ? "iyi" : "kötü"}.`); }
  return y;
}
