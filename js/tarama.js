// İlk 50 coini son kapanan saate göre hesaplar. Verisi eksik coin için sayı üretmez, durumunu yazar.
import { hesapla, sonTamam, SAAT } from "./gostergeler.js"; import { oyVer } from "./oylar.js"; import { BinanceHatasi } from "./binance.js";
const EN_AZ_SAAT = 250; // ölçümde de her coinin ilk 250 saati kullanılmadı
export async function tara({ api, ilerleme = () => {} }) {
  const simdi = await api.zaman(), saat = Math.floor(simdi / SAAT) * SAAT, liste = await api.ilk50(); let biten = 0, hata = null;
  const coinler = await Promise.all(liste.map(async (c) => {
    try { return await coinHesapla(api, c, simdi, saat); } catch (e) { hata ??= e; return { ...c, durum: "hata" }; } finally { ilerleme(++biten, liste.length); }
  }));
  if (!coinler.some((c) => c.durum !== "hata")) throw hata ?? new BinanceHatasi("ag", "Binance'ten veri gelmedi");
  const tam = coinler.filter((c) => c.durum === "tamam"), btc = tam.find((c) => c.sembol === "BTCUSDT");
  return { saat, simdi, coinler, piyasa: { ustunde: tam.filter((c) => son(c.seri.s1.e50) > 0).length, toplam: tam.length, btcYukarida: btc ? son(btc.seri.s1.e200) > 0 : null, btcDegisim: btc?.degisim ?? null } };
}
const son = (x) => x[x.length - 1];
async function coinHesapla(api, c, simdi, saat) {
  const [m, m4, mg] = await Promise.all([api.mumlar(c.sembol, "1h", 499, { simdi }), api.mumlar(c.sembol, "4h", 250, { simdi }), api.mumlar(c.sembol, "1d", 250, { simdi })]), i = m.t.length - 1;
  if (i < 0 || m.t[i] !== saat - SAAT) throw new BinanceHatasi("istek", "Son saatin verisi henüz gelmemiş");
  const temel = { ...c, fiyat: m.c[i], degisim: i >= 24 ? m.c[i] / m.c[i - 24] - 1 : null }, j4 = sonTamam(m4, m.t[i]), jg = sonTamam(mg, m.t[i]);
  if (m.t.length < EN_AZ_SAAT || j4 < 0 || jg < 0) return { ...temel, durum: "kisa" };
  const s1 = hesapla(m), s4 = hesapla(m4), sg = hesapla(mg), oylar = oyVer(s1, i, s4, j4, sg, jg);
  return { ...temel, durum: "tamam", oylar, yukari: oylar.reduce((a, b) => a + b, 0), atr: s1.atr[i], atrOrani: s1.atrp[i], seri: { m, s1, s4, sg, i, j4, jg } };
}
