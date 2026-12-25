// Uygulamanın gösterdiği okları ve fiyat aralıklarını saklar, süre dolunca gerçekte olanla karşılaştırır. Söylenen sonradan değişmez.
import { SAAT } from "./gostergeler.js"; import { tuttu, SURELER } from "./sonuc.js"; import { aralikBul } from "./olasilik.js"; import { gorunum } from "./oylar.js";
const YER = "coinradar.karne", SURUM = 3;
const bos = () => ({ surum: SURUM, bas: null, sonSaat: 0, bekleyen: [], toplam: {}, kapanan: 0, kayip: 0 });
export function karneKur(depo) {
  let d = bos(), mesgul = false, yazildi = true; const ham = depo.oku(YER);
  if (ham) try { const x = JSON.parse(ham); if (x?.surum !== SURUM || !Array.isArray(x.bekleyen) || !x.toplam) throw 0; d = x; } catch { depo.yaz(YER + ".bozuk", ham); }
  const yaz = () => { yazildi = depo.yaz(YER, JSON.stringify(d)) !== false; };
  const ekle = (k, x) => { const r = (d.toplam[k] ??= [0, 0]); r[0]++; r[1] += x ? 1 : 0; };
  return {
    kaydet({ saat, coinler }, tablo) {
      if (saat <= d.sonSaat) return 0;
      const yeni = coinler.filter((c) => c.durum === "tamam").flatMap((c) => SURELER.map((h) => ({ s: c.sembol, t: saat - SAAT, h, y: gorunum(c.oylar, h).yon, r: aralikBul(tablo, h, c.fiyat, c.atrOrani) }))).filter((b) => b.y || b.r);
      if (!yeni.length) return 0;
      d.sonSaat = saat; d.bas ??= saat; d.bekleyen.push(...yeni); yaz(); return yeni.length;
    },
    // mumGetir(sembol, bas, son): bas ile son saatlerini içeren kapanmış mumlar
    async tamamla(mumGetir, simdi) {
      if (mesgul) return; mesgul = true;
      try {
        const grup = new Map(); for (const b of d.bekleyen) if (b.t + (b.h + 1) * SAAT <= simdi) grup.set(b.s, [...(grup.get(b.s) ?? []), b]);
        const bitti = new Set();
        await Promise.all([...grup].map(async ([s, liste]) => {
          liste.sort((a, b) => a.t - b.t); let m = null;
          for (const b of liste) {
            let i = m ? m.t.indexOf(b.t) : -1;
            if (i < 0 || i + b.h >= m.t.length) { try { m = await mumGetir(s, b.t, b.t + b.h * SAAT); } catch (e) { if (e?.tur !== "istek") return; m = { t: [], o: [], h: [], l: [], c: [] }; } i = m.t.indexOf(b.t); }
            bitti.add(b); if (i < 0 || i + b.h >= m.t.length) { d.kayip++; continue; }
            d.kapanan++; if (b.y) ekle(`O|${b.h}|${b.y}`, tuttu(m, i, b.h, b.y));
            if (b.r) { const c = m.c[i + b.h]; ekle(`A|${b.h}`, c >= b.r[0] && c <= b.r[1]); }
          }
        }));
        if (bitti.size) { d.bekleyen = d.bekleyen.filter((b) => !bitti.has(b)); yaz(); }
      } finally { mesgul = false; }
    },
    // Her sayı çifti: [kaç kez söylendi, kaçı tuttu]
    ozet() {
      const al = (k) => [...(d.toplam[k] ?? [0, 0])];
      return { bas: d.bas, bekleyen: d.bekleyen.length, kapanan: d.kapanan, kayip: d.kayip, yazildi, sureler: Object.fromEntries(SURELER.map((h) => [h, { yukselis: al(`O|${h}|1`), dusus: al(`O|${h}|-1`), aralik: al(`A|${h}`) }])) };
    },
  };
}
