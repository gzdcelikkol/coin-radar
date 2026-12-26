// Yön bildiren 28 gösterge. Oy kuralı, tablo.json ölçülürken kullanılan kuralın aynısıdır; değişirse ölçüm yeniden yapılmalı.
const o = (dilim, grup, id, ad, kol, sinir) => ({ dilim, grup, id: dilim + "_" + id, ad, kol, sinir });
export const OYLAR = [
  o("1s", "Trend", "e20", "20'lik ortalama", "e20", 0), o("1s", "Trend", "e50", "50'lik ortalama", "e50", 0), o("1s", "Trend", "e200", "200'lük ortalama", "e200", 0),
  o("1s", "Trend", "x50", "50 ile 200 ortalaması", "x50", 0), o("1s", "Trend", "hist", "MACD farkı", "hist", 0), o("1s", "Trend", "macd", "MACD çizgisi", "macd", 0),
  o("1s", "Trend", "di", "Yön çizgileri (DI)", "di", 0), o("1s", "Trend", "tk", "Ichimoku çizgileri", "tk", 0), o("1s", "Trend", "bulut", "Ichimoku bulutu", "bulut", 0), o("1s", "Trend", "don", "Donchian kanalı", "don", 0.5),
  o("1s", "Hız", "rsi", "RSI", "rsi", 50), o("1s", "Hız", "stochrsi", "Stokastik RSI", "stochrsi", 0.5), o("1s", "Hız", "stoch", "Stokastik", "stoch", 0.5), o("1s", "Hız", "cci", "CCI", "cci", 0), o("1s", "Hız", "pb", "Bollinger bandı", "pb", 0.5),
  o("1s", "Hacim", "obv", "OBV", "obv", 0), o("1s", "Hacim", "mfi", "MFI", "mfi", 0.5), o("1s", "Hacim", "cmf", "Chaikin para akışı", "cmf", 0), o("1s", "Hacim", "vwap", "VWAP", "vwap", 0), o("1s", "Hacim", "alici", "Alıcı payı", "alici24", 0.5),
  o("4s", "4 saatlik", "hist", "MACD farkı", "hist", 0), o("4s", "4 saatlik", "e50", "50'lik ortalama", "e50", 0), o("4s", "4 saatlik", "rsi", "RSI", "rsi", 50), o("4s", "4 saatlik", "di", "Yön çizgileri (DI)", "di", 0),
  o("1g", "Günlük", "hist", "MACD farkı", "hist", 0), o("1g", "Günlük", "e50", "50'lik ortalama", "e50", 0), o("1g", "Günlük", "rsi", "RSI", "rsi", 50), o("1g", "Günlük", "di", "Yön çizgileri (DI)", "di", 0),
];
export function oyVer(s1, i1, s4, i4, sg, ig) {
  return OYLAR.map(({ dilim, kol, sinir }) => { const [s, i] = dilim === "1s" ? [s1, i1] : dilim === "4s" ? [s4, i4] : [sg, ig]; return i >= 0 && s[kol][i] > sinir ? 1 : 0; });
}
// Hangi gösterge hangi süre için okunur: hızlı olanlar 4 saat, yavaş olanlar ve 4 saatlik grafik 10 saat. Günlük grafik (24) yalnızca "şu an" görünümüne girer.
// 28 göstergenin en az bu kadarı yükseliş gösteriyorsa coin listenin üstüne çıkar ve işaretlenir.
export const GUCLU = 25;
const YAVAS = new Set(["1s_e50", "1s_e200", "1s_x50", "1s_macd", "1s_bulut", "1s_don"]);
export const sureBul = (oy) => (oy.dilim === "1g" ? 24 : oy.dilim === "4s" || YAVAS.has(oy.id) ? 10 : 4);
// sure verilmezse 28 göstergenin hepsi sayılır. yon: 1 yükseliş, -1 düşüş, 0 kararsız (oylar ortadan ikiye yakın bölünmüş).
export function gorunum(oylar, sure = null) {
  const q = oylar.filter((_, i) => sure === null || sureBul(OYLAR[i]) === sure), n = q.length, yukari = q.reduce((a, b) => a + b, 0);
  return { yukari, n, yon: yukari * 10 >= n * 6 ? 1 : yukari * 10 <= n * 4 ? -1 : 0 };
}
