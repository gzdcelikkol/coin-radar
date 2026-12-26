// Kapanmış mumları telefonda saklar, sonraki açılışta yalnızca yeni mumlar iner. Kapanmış mum değişmediği için sonuç, hepsini yeniden indirmekle aynıdır.
import { SAAT } from "./gostergeler.js";
const ADIM = { "1h": SAAT, "4h": 4 * SAAT, "1d": 24 * SAAT }, UST_USTE = 2; // son iki mum yeniden istenir: saklanan veri hâlâ aynı mı diye bakılır
export function saklayarak(api, depo) {
  async function mumlar(sembol, aralik, adet, { bas, simdi }) {
    const tumu = () => api.mumlar(sembol, aralik, adet, { bas, simdi }); if (bas) return tumu();
    const adim = ADIM[aralik], yer = `${sembol}|${aralik}`, e = await depo.oku(yer).catch(() => null);
    let m = null;
    if (e?.t?.length > UST_USTE) {
      const eksik = Math.floor(simdi / adim) - 1 - e.t.at(-1) / adim;
      if (eksik === 0) return e;
      if (eksik > 0 && eksik + UST_USTE + 1 < 100) m = ekle(e, await api.mumlar(sembol, aralik, eksik + UST_USTE + 1, { simdi }), adet - 1);
    }
    m ??= await tumu(); if (m.t.length) depo.yaz(yer, m).catch(() => {}); return m;
  }
  return { ...api, mumlar, ayikla: (semboller) => depo.ayikla(semboller).catch(() => {}) };
}
// Yeni mumlar eskinin ucuna tam oturmuyorsa null döner, o zaman hepsi baştan indirilir.
function ekle(e, y, enCok) {
  const k = e.t.indexOf(y.t[0]); if (k < 0) return null;
  for (let j = 0; k + j < e.t.length; j++) if (y.t[j] !== e.t[k + j] || y.o[j] !== e.o[k + j]) return null;
  return Object.fromEntries(Object.keys(y).map((a) => [a, [...e[a].slice(0, k), ...y[a]].slice(-enCok)]));
}

// Tarayıcının kendi deposu. Açılamazsa ya da açılırken takılırsa uygulama saklamadan çalışır.
export function telefonDeposu(ad = "coinradar", sabir = 3000) {
  const istek = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  let acilis = null;
  const ac = () => (acilis ??= new Promise((ok, no) => {
    setTimeout(() => no(new Error("depo yanıt vermedi")), sabir); const r = indexedDB.open(ad, 1); r.onupgradeneeded = () => r.result.createObjectStore("mum");
    r.onsuccess = () => { r.result.onclose = () => { acilis = null; }; ok(r.result); }; r.onerror = () => no(r.error);
  }));
  const yap = async (kip, is) => { try { return await is((await ac()).transaction("mum", kip).objectStore("mum")); } catch (e) { acilis = null; throw e; } }; // sonraki istek depoyu yeniden açmayı dener
  return {
    oku: (k) => yap("readonly", (d) => istek(d.get(k))),
    yaz: (k, v) => yap("readwrite", (d) => istek(d.put(v, k))),
    // Listeden çıkan coinlerin mumları silinir, depo büyümez.
    ayikla: (semboller) => yap("readwrite", async (d) => { const kal = new Set(semboller); for (const k of await istek(d.getAllKeys())) if (!kal.has(k.split("|")[0])) d.delete(k); }),
  };
}
