// İlk 200 coini son kapanan saate göre hesaplar. Verisi eksik coin için sayı üretmez, durumunu yazar.
import { hesapla, sonTamam, SAAT } from "./gostergeler.js"; import { oyVer } from "./oylar.js"; import { BinanceHatasi } from "./binance.js";
const EN_AZ_SAAT = 250; // ölçümde de her coinin ilk 250 saati kullanılmadı
export const ILK_GRUP = 50; // en çok işlem gören bu kadar coin hazır olunca ilkHazir çağrılır, kalanlar "bekliyor" görünür
export async function tara({ api, ilerleme = () => {}, ilkHazir = () => {} }) {
  const simdi = await api.zaman(), saat = Math.floor(simdi / SAAT) * SAAT, liste = await api.ilkCoinler(); let biten = 0, hata = null;
  const coinler = liste.map((c) => ({ ...c, durum: "bekliyor" })), sonucYap = () => ({ saat, simdi, coinler: [...coinler], piyasa: piyasaYap(coinler) }); let ilkKalan = Math.min(ILK_GRUP, liste.length);
  await Promise.all(liste.map(async (c, n) => {
    try { coinler[n] = await coinHesapla(api, c, simdi, saat); } catch (e) { hata ??= e; coinler[n] = { ...c, durum: "hata" }; }
    ilerleme(++biten, liste.length); if (n < ILK_GRUP && --ilkKalan === 0 && biten < liste.length && coinler.some((x) => x.durum === "tamam")) ilkHazir(sonucYap());
  }));
  if (!coinler.some((c) => c.durum !== "hata")) throw hata ?? new BinanceHatasi("ag", "Binance'ten veri gelmedi");
  api.ayikla?.(liste.map((c) => c.sembol)); return sonucYap();
}
const piyasaYap = (coinler) => ({ btcDegisim: coinler.find((c) => c.sembol === "BTCUSDT" && c.durum === "tamam")?.degisim ?? null });
async function coinHesapla(api, c, simdi, saat) {
  const [m, m4, mg] = await Promise.all([api.mumlar(c.sembol, "1h", 499, { simdi }), api.mumlar(c.sembol, "4h", 250, { simdi }), api.mumlar(c.sembol, "1d", 250, { simdi })]), i = m.t.length - 1;
  if (i < 0 || m.t[i] !== saat - SAAT) throw new BinanceHatasi("istek", "Son saatin verisi henüz gelmemiş");
  const temel = { ...c, fiyat: m.c[i], degisim: i >= 24 ? m.c[i] / m.c[i - 24] - 1 : null }, j4 = sonTamam(m4, m.t[i]), jg = sonTamam(mg, m.t[i]);
  if (m.t.length < EN_AZ_SAAT || j4 < 0 || jg < 0) return { ...temel, durum: "kisa" };
  const s1 = hesapla(m), oylar = oyVer(s1, i, hesapla(m4), j4, hesapla(mg), jg);
  return { ...temel, durum: "tamam", oylar, yukari: oylar.reduce((a, b) => a + b, 0), atr: s1.atr[i], atrOrani: s1.atrp[i], seri: seriYap(m, m4, mg, { i, j4, jg }) };
}
// 200 coinin bütün gösterge dizileri telefonun belleğini boşuna doldurur. Yalnızca mumlar tutulur, diziler coin sayfası açılınca yeniden hesaplanır.
let acik = null;
function seriYap(m, m4, mg, yer) {
  const al = (ad) => { if (acik?.m !== m) acik = { m, s1: hesapla(m), s4: hesapla(m4), sg: hesapla(mg) }; return acik[ad]; };
  return { m, ...yer, get s1() { return al("s1"); }, get s4() { return al("s4"); }, get sg() { return al("sg"); } };
}
