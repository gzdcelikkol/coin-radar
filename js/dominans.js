// Dolar (USDT) ve BTC dominansı: bütün kripto piyasası içindeki payları. TOTAL2: BTC dışındaki bütün coinlerin toplam değeri, TOTAL3: BTC ve ETH dışındakilerin. CoinGecko'nun herkese açık verisinden okunur, hesap ya da anahtar istemez.
const ADRES = "https://api.coingecko.com/api/v3";
export const ESIK = 0.1; // puan: 24 saatte bundan az oynadıysa "pek değişmedi" yazılır, ölçüm de aynı sınırla yapıldı
export const ESIK_TOTAL = 0.01; // TOTAL2 ve TOTAL3 için sınır: 24 saatte %1
export const ESKI = 3 * 3600000; // bundan eski dominans gösterilmez
export async function dominansGetir(getir = (u, a) => fetch(u, a)) {
  const al = async (yol) => { const c = await getir(ADRES + yol, { signal: AbortSignal.timeout(15000) }); if (!c.ok) throw new Error("CoinGecko " + c.status); return c.json(); };
  const [g, liste] = await Promise.all([al("/global"), al("/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1")]);
  return dominansHesapla(g.data, liste);
}
// Bugünkü pay CoinGecko'nun kendi sayısıdır. 24 saat önceki pay, en büyük 250 coinin fiyat değişimleri toplanarak bulunur:
// CoinGecko'nun hazır "toplam piyasa 24 saatte ne kadar değişti" sayısı bazen yanlış çıkıyor (26 Aralık 2026: %6,2 dedi, gerçekte %2,4).
export function dominansHesapla(g, liste) {
  const c = liste.filter((x) => x.market_cap > 0 && x.price_change_percentage_24h > -100).map((x) => ({ id: x.id, simdi: x.market_cap, once: x.market_cap / (1 + x.price_change_percentage_24h / 100) }));
  const S = c.reduce((a, x) => a + x.simdi, 0), O = c.reduce((a, x) => a + x.once, 0);
  if (c.length < 200) throw new Error("dominans verisi eksik");
  const pay = (id, kisa) => { const x = c.find((y) => y.id === id), simdi = g.market_cap_percentage?.[kisa], once = x && (simdi * (x.once / x.simdi)) / (O / S); if (!(simdi > 0 && simdi < 100 && once > 0 && once < 100)) throw new Error("dominans verisi eksik"); return { simdi, once }; };
  const usdt = pay("tether", "usdt"), btc = pay("bitcoin", "btc"), eth = pay("ethereum", "eth"), T = g.total_market_cap?.usd; if (!(T > 0)) throw new Error("dominans verisi eksik");
  const kalan = (cikan) => { const b = 1 - cikan.reduce((a, x) => a + x.simdi, 0) / 100, e = 1 - cikan.reduce((a, x) => a + x.once, 0) / 100; if (!(b > 0 && e > 0)) throw new Error("dominans verisi eksik"); return { simdi: T * b, once: T * (O / S) * e }; };
  return { zaman: g.updated_at * 1000, usdt, btc, total2: kalan([btc]), total3: kalan([btc, eth]) };
}
export const dominansYon = ({ simdi, once }) => (simdi - once >= ESIK ? 1 : simdi - once <= -ESIK ? -1 : 0);
export const totalDegisim = ({ simdi, once }) => simdi / once - 1;
export const totalYon = (x) => { const d = totalDegisim(x); return d >= ESIK_TOTAL ? 1 : d <= -ESIK_TOTAL ? -1 : 0; };
