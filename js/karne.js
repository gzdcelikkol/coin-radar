// Uygulamanın söylediği yüzdeleri saklar, 24 saat sonra gerçekte olanla karşılaştırır. Söylenen yüzde sonradan değişmez.
import { SAAT } from "./gostergeler.js"; import { islemSonucu, silindi, SURE } from "./sonuc.js"; import { KALDIRACLAR, guvenBul, silinmeBul, yonBul } from "./olasilik.js";
const YER = "coinradar.karne", SINIR = [0, 2, 5, 10, 20, 30, 50, 101];
const bos = () => ({ surum: 2, bas: null, sonSaat: 0, bekleyen: [], toplam: {}, kapanan: 0, kayip: 0 });
export function karneKur(depo) {
  let d = bos(), mesgul = false, yazildi = true; const ham = depo.oku(YER);
  if (ham) try { const x = JSON.parse(ham); if (x?.surum !== 2 || !Array.isArray(x.bekleyen) || !x.toplam) throw 0; d = x; } catch { depo.yaz(YER + ".bozuk", ham); }
  const yaz = () => { yazildi = depo.yaz(YER, JSON.stringify(d)) !== false; };
  const ekle = (k, x, y) => { const r = (d.toplam[k] ??= [0, 0, 0]); r[0]++; r[1] += x ? 1 : 0; r[2] += y; };
  return {
    kaydet({ saat, coinler }, tablo) {
      if (saat <= d.sonSaat) return 0;
      const yeni = coinler.filter((c) => c.durum === "tamam" && yonBul(c.yukari)).map((c) => { const y = yonBul(c.yukari); return { s: c.sembol, t: saat - SAAT, a: c.atr, y, g: guvenBul(tablo, y, c.yukari)?.oran ?? null, k: KALDIRACLAR.map((x) => silinmeBul(tablo, y, x, c.atrOrani)?.oran ?? null) }; });
      if (!yeni.length) return 0;
      d.sonSaat = saat; d.bas ??= saat; d.bekleyen.push(...yeni); yaz(); return yeni.length;
    },
    async tamamla(mumGetir, simdi) {
      if (mesgul) return; mesgul = true;
      try {
        const grup = new Map(); for (const b of d.bekleyen) if (b.t + (SURE + 1) * SAAT <= simdi) grup.set(b.s, [...(grup.get(b.s) ?? []), b]);
        const bitti = new Set();
        await Promise.all([...grup].map(async ([s, liste]) => {
          liste.sort((a, b) => a.t - b.t); let m = null;
          for (const b of liste) {
            let i = m ? m.t.indexOf(b.t) : -1;
            if (i < 0 || i + SURE >= m.t.length) { try { m = await mumGetir(s, b.t); } catch (e) { if (e?.tur !== "istek") return; m = { t: [], o: [], h: [], l: [], c: [] }; } i = m.t.indexOf(b.t); }
            bitti.add(b); if (i < 0 || i + SURE >= m.t.length) { d.kayip++; continue; }
            d.kapanan++;
            if (b.g !== null) { const r = islemSonucu(m, i, b.y, b.a); ekle(`G|${Math.round(b.g * 100)}`, r > 0, r); }
            KALDIRACLAR.forEach((x, xi) => { const p = b.k[xi]; if (p !== null) ekle(`R|${x}|${SINIR.findLastIndex((u) => p * 100 >= u)}`, silindi(m, i, b.y, x), p); });
          }
        }));
        if (bitti.size) { d.bekleyen = d.bekleyen.filter((b) => !bitti.has(b)); yaz(); }
      } finally { mesgul = false; }
    },
    ozet(kaldirac) {
      const al = (on) => Object.entries(d.toplam).filter(([k]) => k.startsWith(on)).map(([k, r]) => [Number(k.slice(on.length)), r]).sort((a, b) => a[0] - b[0]);
      return { bas: d.bas, bekleyen: d.bekleyen.length, kapanan: d.kapanan, kayip: d.kayip, yazildi, guven: al("G|").map(([oran, [n, kazanan, t]]) => ({ oran, n, kazanan, ortalama: t / n })), silinme: al(`R|${kaldirac}|`).map(([b, [n, silinen, t]]) => ({ alt: SINIR[b], ust: Math.min(SINIR[b + 1], 100), n, silinen, soylenen: t / n })) };
    },
  };
}
