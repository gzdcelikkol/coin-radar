// Binance'in herkese açık vadeli işlem verisi. Hesap, anahtar ya da işlem yok, yalnızca okur.
import { SAAT } from "./gostergeler.js";
const ADRES = "https://fapi.binance.com";
export const COIN_SAYISI = 200;
const SABIT = new Set(["USDC", "FDUSD", "TUSD", "USDP", "DAI", "BUSD", "USDE", "USD1", "XUSD", "BFUSD", "RLUSD", "USDS", "PYUSD", "EUR", "EURI", "AEUR"]);
export class BinanceHatasi extends Error { constructor(tur, m) { super(m); this.tur = tur; } } // tur: ag | engel | sinir | istek

export function binanceKur({ getir = (u, a) => fetch(u, a), bekle = (ms) => new Promise((r) => setTimeout(r, ms)), enCokIstek = 20 } = {}) {
  let calisan = 0; const sira = [];
  const izin = () => new Promise((r) => { if (calisan < enCokIstek) { calisan++; r(); } else sira.push(r); });
  const birak = () => { const r = sira.shift(); if (r) r(); else calisan--; };
  async function iste(yol) {
    await izin();
    try {
      for (let d = 1; ; d++) {
        let c; try { c = await getir(ADRES + yol, { signal: AbortSignal.timeout(15000), cache: "no-store" }); if (c.ok) return await c.json(); } catch { c = null; }
        if (c?.status === 403 || c?.status === 451) throw new BinanceHatasi("engel", "Binance bu ağdan erişime izin vermiyor");
        const sinir = c?.status === 429 || c?.status === 418;
        if (c && !sinir && c.status < 500) throw new BinanceHatasi("istek", `Binance ${c.status} döndü`);
        if (d >= 3) throw sinir ? new BinanceHatasi("sinir", "Binance çok sık istek geldiğini söylüyor") : new BinanceHatasi("ag", "Binance'e ulaşılamadı");
        await bekle(sinir ? Math.min(Number(c.headers.get("retry-after")) || 10, 60) * 1000 : 1000 * d);
      }
    } finally { birak(); }
  }
  return {
    zaman: async () => (await iste("/fapi/v1/time")).serverTime,
    async ilkCoinler(adet = COIN_SAYISI) {
      const [b, h] = await Promise.all([iste("/fapi/v1/exchangeInfo"), iste("/fapi/v1/ticker/24hr")]), v = new Map(h.map((x) => [x.symbol, Number(x.quoteVolume)]));
      return b.symbols.filter((s) => s.contractType === "PERPETUAL" && s.status === "TRADING" && s.quoteAsset === "USDT" && s.underlyingType === "COIN" && !SABIT.has(s.baseAsset) && v.has(s.symbol))
        .sort((x, y) => v.get(y.symbol) - v.get(x.symbol)).slice(0, adet).map((s) => ({ sembol: s.symbol, ad: s.symbol.replace(/USDT$/, "") }));
    },
    async mumlar(sembol, aralik, adet, { bas, simdi }) {
      const r = await iste(`/fapi/v1/klines?symbol=${encodeURIComponent(sembol)}&interval=${aralik}&limit=${adet}${bas ? `&startTime=${bas}` : ""}`), k = r.filter((x) => x[6] < simdi), al = (j) => k.map((x) => Number(x[j]));
      return { t: al(0), o: al(1), h: al(2), l: al(3), c: al(4), v: al(7), a: al(10), son: k.map((x) => x[6] + 1 - SAAT) };
    },
    async fonlama() { return new Map((await iste("/fapi/v1/premiumIndex")).map((x) => [x.symbol, Number(x.lastFundingRate)])); },
    async acikPozisyon(sembol) { const r = await iste(`/futures/data/openInterestHist?symbol=${encodeURIComponent(sembol)}&period=1h&limit=25`); if (!r.length) return null; const s = Number(r.at(-1).sumOpenInterestValue), i = Number(r[0].sumOpenInterest); return { deger: s, degisim: r.length >= 25 && i ? Number(r.at(-1).sumOpenInterest) / i - 1 : null }; },
  };
}
