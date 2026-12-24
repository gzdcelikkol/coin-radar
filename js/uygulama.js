import { SAAT } from "./gostergeler.js"; import { KALDIRACLAR, uzaklik, guvenBul, silinmeBul, yonBul } from "./olasilik.js";
import { binanceKur } from "./binance.js"; import { tara } from "./tarama.js"; import { karneKur } from "./karne.js"; import { tazelik, yeniSaatVar, hesapGerek } from "./tazelik.js";
import { yorumla, yonsuz } from "./yorumlar.js"; import { ciz, bul, KATMANLAR } from "./grafik.js"; import { yuzde, fiyat, tam, ondalik, para, kaci, guvenli } from "./bicim.js";

const depo = { oku(k) { try { return localStorage.getItem(k); } catch { return null; } }, yaz(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const okuJson = (k, yoksa) => { try { return JSON.parse(depo.oku(k)) ?? yoksa; } catch { return yoksa; } };
const sayfa = document.getElementById("sayfa"), api = binanceKur(), karne = karneKur(depo);
const SIRALAR = ["hacim", "coin", "guven", "silinme"], ayar = { kaldirac: 10, sira: "hacim", yildiz: [], katman: "bollinger", ayrinti: false, ...okuJson("coinradar.ayar", {}) };
if (!KALDIRACLAR.includes(ayar.kaldirac)) ayar.kaldirac = 10; if (!SIRALAR.includes(ayar.sira)) ayar.sira = "hacim"; if (!Array.isArray(ayar.yildiz)) ayar.yildiz = []; if (!KATMANLAR[ayar.katman] || ayar.katman === "sade") ayar.katman = "bollinger";
let tablo = null, sonuc = okuJson("coinradar.son", null), hata = null, mesgul = false, biten = [0, 50], saatFarki = 0, sonDeneme = 0, tekrar = 0, eskiGorunen = false, secili = null; const ek = new Map(), acikGrup = new Set();
if (!Array.isArray(sonuc?.coinler) || !sonuc.saat) sonuc = null;
const simdi = () => Date.now() + saatFarki, yon = (c) => yonBul(c.yukari), guven = (c) => (yon(c) ? guvenBul(tablo, yon(c), c.yukari) : null);
// Kararsız coinde iki yönden riski yüksek olan yazılır. Coin bazında ölçüm yoksa genel ortalama, işaretiyle birlikte.
function silinme(c, k = ayar.kaldirac) {
  const y = (yon(c) ? [yon(c)] : [1, -1]).map((v) => { const s = silinmeBul(tablo, v, k, c.atrOrani); return { oran: s ? s.oran : tablo.silinmeOrtalama[v][k], ort: !s }; });
  return y.sort((a, b) => b.oran - a.oran)[0];
}
const YON = { 1: ["art", "▲", "Yükseliş"], "-1": ["eks", "▼", "Düşüş"], 0: ["ikincil", "", "Kararsız"] };
const yonYaz = (c, sinif = "") => { const [r, ok, ad] = YON[yon(c)]; return `<span class="yonu ${r} ${sinif}">${ok ? `<span aria-hidden="true">${ok}</span> ` : ""}${ad}</span>`; };
const yuzde100 = (x) => (x > 0 && x < 0.005 ? "%1'den az" : yuzde(x));
const degisimYaz = (x) => `<span class="${x < 0 ? "eks" : "art"}">${yuzde(x, 1, true)}</span>`;
const HATA = { ag: "Binance'e ulaşılamadı. İnternet bağlantısını kontrol et, bir dakika içinde kendiliğinden yeniden denenir.", engel: "Binance bu ağdan erişime izin vermiyor. Wi-Fi ile mobil veri arasında geçiş yapmak işe yarayabilir.", sinir: "Binance çok sık istek geldiğini söylüyor. Bir dakika içinde kendiliğinden yeniden denenir.", istek: "Binance beklenmeyen bir yanıt verdi. Bir dakika içinde yeniden denenir.", ic: "Hesaplama sırasında bir sorun çıktı. Sayfayı kapatıp yeniden aç." };

const dugmeler = (ad, tur, secenek, deger, sinif = "") => `<div class="parca ${sinif}" role="group" aria-label="${ad}">${secenek.map(([v, t]) => `<button data-is="${tur}" data-deger="${v}" aria-pressed="${v === deger}">${t}</button>`).join("")}</div>`;
const secimler = () => `<div class="secim"><span id="kal">Kaldıraç</span>${dugmeler("Kaldıraç", "kaldirac", KALDIRACLAR.map((k) => [k, k + "x"]), ayar.kaldirac)}</div>`;
function durumlar() {
  let y = ""; const z = sonuc && tazelik(sonuc.saat, simdi());
  if (hata) y += `<p class="uyari" role="alert">${HATA[hata] ?? HATA.ag}${sonuc ? ` Ekrandakiler ${z.metin} hesabı.` : ""}</p>`; else if (z?.eski) y += `<p class="uyari" role="status">Bu sayılar eski: ${z.metin} hesabı. ${mesgul ? "Yenisi hazırlanıyor." : "Yenilemek için yukarıdaki düğmeye bas."}</p>`;
  if (!karne.ozet(10).yazildi) y += `<p class="uyari">Telefonda yer kalmadığı için karne kaydedilemiyor.</p>`; return y;
}
const ilerle = () => (mesgul ? `<svg class="ilerle" role="img" aria-label="${biten[1]} coinin ${biten[0]} tanesi hesaplandı"><rect class="iz-zemin" width="100%" height="4" rx="2"/><rect class="dolu" width="${Math.max(2, (biten[0] / biten[1]) * 100).toFixed(0)}%" height="4" rx="2"/></svg>` : "");

function sirali() {
  const v = { guven: (c) => guven(c)?.oran ?? -1, silinme: (c) => silinme(c).oran + c.atrOrani / 1000 }[ayar.sira], yil = new Set(ayar.yildiz), d = { tamam: 0, kisa: 1, hata: 2 };
  return [...sonuc.coinler].map((c, i) => [c, i]).sort(([a, i], [b, j]) => yil.has(b.sembol) - yil.has(a.sembol) || d[a.durum] - d[b.durum] || (ayar.sira === "coin" ? a.ad.localeCompare(b.ad, "tr") : v && a.durum === "tamam" ? v(b) - v(a) : 0) || i - j).map(([c]) => c);
}
function satir(c) {
  const yil = ayar.yildiz.includes(c.sembol) ? "★ " : "", ad = guvenli(c.ad), bas = `<span class="coin"><b>${yil}${ad}</b>${Number.isFinite(c.fiyat) ? `<span class="ikincil">${fiyat(c.fiyat)}</span>${Number.isFinite(c.degisim) ? degisimYaz(c.degisim) : ""}` : ""}</span>`;
  if (c.durum !== "tamam") return `<li><div class="satir izgara">${bas}<span class="ikincil kucuk">${c.durum === "kisa" ? "Geçmişi kısa, hesaplanamıyor" : "Verisi gelmedi"}</span></div></li>`;
  const g = guven(c), s = silinme(c), et = `${ad}. 28 göstergeden ${Math.max(c.yukari, 28 - c.yukari)} tanesi ${YON[yon(c)][2]} diyor. Güven ${g ? yuzde(g.oran) : "yok"}. ${ayar.kaldirac}x silinme ${s.ort ? "ortalama " : ""}${yuzde100(s.oran)}.`;
  return `<li><a class="satir izgara" href="#/coin/${encodeURIComponent(c.sembol)}" aria-label="${et}">${bas}<span>${yonYaz(c)}<span class="kactan">28'de ${Math.max(c.yukari, 28 - c.yukari)}</span></span><span class="sag buyuk rakam">${g ? yuzde(g.oran) : "–"}</span><span class="sag buyuk rakam riskli">${s.ort ? `<small>ort.</small> ` : ""}${s.oran < 0.005 ? "&lt;%1" : yuzde(s.oran)}</span></a></li>`;
}
function liste() {
  const z = sonuc && tazelik(sonuc.saat, simdi()), b = (k, t, sag = "") => `<button class="${sag}" data-is="sira" data-deger="${k}" aria-pressed="${ayar.sira === k}">${t}</button>`;
  return `<header class="ust"><div class="ust-satir"><h1>Coin Radar</h1><button class="yenile" data-is="yenile"${mesgul ? " disabled" : ""}>${mesgul ? `${biten[0]} / ${biten[1]} coin` : "Yenile"}</button></div>
    <p class="ikincil kucuk">${z ? `Saat ${z.metin} hesabı` : "İlk hesap yapılıyor"}</p>${ilerle()}${secimler()}</header>${durumlar()}
    ${sonuc ? `<section class="bolum anlat"><p><b>Güven:</b> geçmişte böyle 100 işlemden kaçı kârla bitmiş. %50 yazı tura demek.</p><p><b class="riskli">Silinme:</b> ${ayar.kaldirac}x ile girilen 100 pozisyondan kaçı 24 saatte silinmiş.</p></section>
    <section class="liste" aria-label="Coinler"><div class="izgara basliklar">${b("coin", "Coin")}<span>Göstergeler</span>${b("guven", "Güven", "sag")}${b("silinme", "Silinme", "sag")}</div><ul>${sirali().map(satir).join("")}</ul></section>
    <div class="not"><p>Sıralama: ${ayar.sira === "hacim" ? "en çok işlem gören coin en üstte." : `${{ coin: "ada", guven: "güvene", silinme: "silinmeye" }[ayar.sira]} göre. <button class="bag" data-is="sira" data-deger="hacim">İşlem hacmine göre sırala</button>`}</p>${sonuc.coinler.some((c) => c.durum === "tamam" && silinme(c).ort) ? "<p>\"ort.\" yazanlar o coine özel değil, bütün coinlerin ortalaması.</p>" : ""}</div>` : hata ? "" : `<p class="bos">50 coin hesaplanıyor. İlk açılışta yaklaşık 10 saniye sürer.</p>`}`;
}

function coinSayfasi(sembol) {
  const c = sonuc?.coinler.find((x) => x.sembol === sembol), geri = `<a class="geri" href="#/" data-is="geri"><svg viewBox="0 0 11 18" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg>Liste</a>`;
  if (!c) return `<header class="ust">${geri}</header>${durumlar()}<p class="bos">${sonuc ? "Bu coin şu an ilk 50 içinde değil." : "Hesaplanıyor."}</p>`;
  const y = ayar.yildiz.includes(sembol), ust = `<header class="ust"><div class="ust-satir">${geri}<button class="yildiz" data-is="yildiz" data-deger="${guvenli(sembol)}" aria-pressed="${y}" aria-label="${y ? "Üste sabitlemeyi kaldır" : "Listenin üstüne sabitle"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z"/></svg></button></div>
    <div class="ust-satir"><h1>${guvenli(c.ad)}</h1><p><span class="rakam buyuk">${fiyat(c.fiyat)}</span></p></div><div class="ust-satir kucuk ikincil"><span>${tazelik(sonuc.saat, simdi()).metin} kapanışı, dolar</span><span>24 saatte ${Number.isFinite(c.degisim) ? degisimYaz(c.degisim) : "–"}</span></div></header>${durumlar()}`;
  if (c.durum !== "tamam") return ust + `<p class="bos">${c.durum === "kisa" ? "Bu coin yeni listelenmiş. Göstergeler en az 250 saatlik geçmiş ister, o yüzden sayı yazılmıyor." : "Bu coinin verisi son denemede gelmedi."}</p>`;
  const g = guven(c), s = silinme(c), sr = c.seri, y1 = yon(c), k = ayar.kaldirac, n100 = (x) => kaci(Math.round(x * 100));
  const GRUP = { "Trend": "Trend", "Hız": "Hız", "Hacim": "Hacim", "4 saatlik": "4 saatlik görünüm", "Günlük": "Günlük görünüm" };
  return ust + `<section class="bolum ozet">
    <div><span class="deger">${yonYaz(c)}</span><p>28 göstergeden ${kaci(c.yukari)} yükseliş, ${kaci(28 - c.yukari)} düşüş diyor.</p></div>
    <div><span class="deger rakam">${g ? yuzde(g.oran) : "–"}</span><p><b>Güven.</b> ${g ? `Geçmişte göstergeler böyleyken ${y1 === 1 ? "yükselişe" : "düşüşe"} girilen 100 işlemden ${n100(g.oran)} kârla bitmiş. %50 yazı tura demek.` : "Göstergeler ikiye bölünmüş, bir yön göstermiyor."}</p></div>
    <div><span class="deger rakam riskli">${yuzde100(s.oran)}</span><p><b>Silinme, ${k}x.</b> ${s.oran < 0.005 ? "Nadir: 24 saat içinde silinen, 100 pozisyonda 1'den az." : `${s.ort ? "Bu coine özel değil, bütün coinlerin ortalaması:" : "Bu kadar oynak coinlerde"} 100 pozisyondan ${n100(s.oran)} 24 saat içinde silinmiş.`}</p></div></section>
  <section class="bolum"><h2>Hangi kaldıraçta ne olur</h2><table class="tablo"><thead><tr><th scope="col">Kaldıraç</th><th scope="col">${y1 === 1 ? "Buraya düşerse silinir" : y1 === -1 ? "Buraya çıkarsa silinir" : "Silinme fiyatı"}</th><th scope="col">24 saatte silinme</th></tr></thead><tbody>${KALDIRACLAR.map((x) => { const p = silinme(c, x); return `<tr${x === k ? ' class="secili"' : ""}><td><button class="bag rakam" data-is="kaldirac" data-deger="${x}">${x}x</button></td><td class="rakam">${y1 ? fiyat(c.fiyat * (1 - y1 * uzaklik(x))) : `${fiyat(c.fiyat * (1 - uzaklik(x)))} / ${fiyat(c.fiyat * (1 + uzaklik(x)))}`}</td><td class="rakam">${p.ort ? "ort. " : ""}${yuzde100(p.oran)}</td></tr>`; }).join("")}</tbody></table>
    <p class="kucuk ikincil not-ust">Fiyatlar yaklaşıktır, Binance'teki teminat ayarına göre değişir.</p></section>
  ${sr ? `<section class="bolum"><h2>Son 3 gün</h2>${ayar.ayrinti ? dugmeler("Grafik üstünde göster", "katman", Object.entries(KATMANLAR).filter(([a]) => a !== "sade").map(([a, v]) => [a, v[0]]), ayar.katman) : ""}<div class="grafik-kutu${ayar.ayrinti ? "" : " kisa"}"><canvas id="grafik" role="img" aria-label="${guvenli(c.ad)} saatlik fiyat grafiği"></canvas></div><p class="okuma" id="okuma" aria-live="off"></p>
    ${ayar.ayrinti ? `<div class="anahtar">${KATMANLAR[ayar.katman][1].map(([t, n]) => `<span><svg aria-hidden="true"><rect class="k${n}" width="18" height="4" y="2" rx="2"/></svg>${t}</span>`).join("")}<span>MACD bölümünde <svg aria-hidden="true"><rect class="k1" width="18" height="4" y="2" rx="2"/></svg>MACD, <svg aria-hidden="true"><rect class="k2" width="18" height="4" y="2" rx="2"/></svg>sinyal.</span></div>` : ""}
    <button class="bag genis" data-is="ayrinti">${ayar.ayrinti ? "Sade grafiğe dön" : "Grafikte göstergeleri göster"}</button></section>
  <section class="bolum"><h2>Göstergeler ne diyor</h2>${yorumla(c).map((gr) => { const a = gr.satirlar.filter((x) => x.yukari).length; return `<details class="grup" data-grup="${gr.ad}"${acikGrup.has(gr.ad) ? " open" : ""}><summary><b>${GRUP[gr.ad]}</b><span><span class="art">▲ ${a}</span> <span class="eks">▼ ${gr.satirlar.length - a}</span></span></summary>${gr.satirlar.map((x) => `<div class="gosterge"><b>${x.ad}</b>${x.yukari === null ? "" : `<span class="yon ${x.yukari ? "art" : "eks"}">${x.yukari ? "▲ yükseliş" : "▼ düşüş"}</span>`}<p>${x.cumle}</p></div>`).join("")}</details>`; }).join("")}
    <details class="grup" data-grup="diger"${acikGrup.has("diger") ? " open" : ""}><summary><b>Diğer bilgiler</b></summary>${yonsuz(c, sonuc.piyasa, ek.get(sembol)).map((x) => `<div class="gosterge"><b>${x.ad}</b><p>${x.cumle}</p></div>`).join("")}</details></section>` : `<p class="bos">Grafik ve yorumlar yeni hesap bitince gelir.</p>`}`;
}
function karneSayfasi() {
  const o = karne.ozet(ayar.kaldirac), t = (bas, satirlar) => `<table class="tablo"><thead><tr>${bas.map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${satirlar.map((r) => `<tr>${r.map((x) => `<td class="rakam">${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  return `<header class="ust"><h1>Karne</h1><p class="ikincil kucuk">Uygulama ne dedi, sonra ne oldu</p></header>
    ${o.kapanan ? `<section class="bolum"><h2>Güven</h2>${t(["Uygulama dedi ki", "Kaç kez", "Gerçekte kârla biten"], o.guven.map((r) => [yuzde(r.oran / 100), tam(r.n), yuzde(r.kazanan / r.n)]))}</section>
    <section class="bolum"><h2>Silinme</h2>${secimler()}${o.silinme.length ? t(["Uygulama dedi ki", "Kaç kez", "Gerçekte silinen"], o.silinme.map((r) => [yuzde(r.soylenen), tam(r.n), yuzde(r.silinen / r.n)])) : `<p class="ikincil not-ust">Bu kaldıraç için henüz kayıt yok.</p>`}</section>
    <p class="not">${tam(o.kapanan)} tahminin sonucu belli oldu, ${tam(o.bekleyen)} tahmin 24 saatinin dolmasını bekliyor.${o.kayip ? ` ${tam(o.kayip)} tahminin verisi bulunamadı.` : ""} Birkaç günlük karneden sonuç çıkarmamak gerekir.</p>` : `<p class="bos">${o.bekleyen ? `${tam(o.bekleyen)} tahmin kaydedildi. ` : ""}İlk sonuçlar 24 saat sonra, sayfa açıldığında gelir.</p>`}`;
}
function nasilSayfasi() {
  const hep = [...tablo.guven[1], ...tablo.guven[-1]].map((r) => r.oran), t = (s) => new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(s));
  return `<header class="ust"><h1>Nasıl okunur</h1></header>
  <section class="bolum yazi"><h2>Göstergeler</h2><p>RSI, MACD, Bollinger gibi 28 göstergenin çoğunluğu ne diyorsa o yazar: yükseliş ya da düşüş.</p></section>
  <section class="bolum yazi"><h2>Güven</h2><p>Göstergeler geçmişte de böyleyken o yöne girilen 100 işlemden kaçının kârla bittiği.</p><p>Bu sayı hep ${yuzde(Math.min(...hep))} ile ${yuzde(Math.max(...hep))} arasında çıkıyor. Yani göstergelerin hepsi aynı şeyi söylese bile sonuç yazı turaya yakın.</p>${Math.max(...[...tablo.guven[1], ...tablo.guven[-1]].map((r) => r.ortalama)) < 0.001 ? "<p>Masraf düşülünce ortalama işlem ya zarar etmiş ya da başa baş kalmış.</p>" : ""}</section>
  <section class="bolum yazi"><h2 class="riskli">Silinme</h2><p>Seçtiğin kaldıraçla girilen 100 pozisyondan kaçının 24 saat içinde silindiği. Coin ne kadar oynaksa sayı o kadar büyür.</p></section>
  <section class="bolum yazi"><h2>Nereden geliyor</h2><p>${tablo.coin} coinin ${t(tablo.veriBas)} ile ${t(tablo.veriSon)} arasındaki Binance vadeli fiyatlarından ölçüldü. İşlemler en geç 24 saatte kapatılmış, hedef ile zarar kes eşit uzaklığa konmuş ve %0,1 masraf düşülmüş sayıldı.</p><p>Geçmişte olan, gelecekte olacağın garantisi değildir. Uygulama işlem açmaz, yatırım tavsiyesi vermez.</p></section>`;
}

let sonYol = null;
function goster() {
  if (!tablo) return; eskiGorunen = eskiMi(); const yol = decodeURIComponent(location.hash.slice(2) || ""), coin = yol.startsWith("coin/") ? yol.slice(5) : null, sekme = coin ? "liste" : yol === "karne" ? "karne" : yol === "nasil" ? "nasil" : "liste";
  const odak = document.activeElement?.dataset?.is ? [document.activeElement.dataset.is, document.activeElement.dataset.deger] : null, y = yol === sonYol ? scrollY : yol === "" ? listeYeri : 0; if (yol !== sonYol) { secili = null; acikGrup.clear(); }
  sayfa.innerHTML = coin ? coinSayfasi(coin) : sekme === "karne" ? karneSayfasi() : sekme === "nasil" ? nasilSayfasi() : liste();
  document.querySelectorAll(".sekmeler a").forEach((a) => (a.dataset.sekme === sekme ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (yol !== sonYol && sonYol !== null) sayfa.focus({ preventScroll: true }); else if (odak) [...sayfa.querySelectorAll(`[data-is="${odak[0]}"]`)].find((b) => b.dataset.deger === odak[1])?.focus({ preventScroll: true });
  sonYol = yol; scrollTo(0, y); grafik(); if (coin) ekBilgi(coin); for (const d of sayfa.querySelectorAll("details[data-grup]")) d.addEventListener("toggle", () => acikGrup[d.open ? "add" : "delete"](d.dataset.grup));
}
let listeYeri = 0; addEventListener("scroll", () => { if (sonYol === "") listeYeri = scrollY; }, { passive: true });
const seriAl = () => sonuc?.coinler.find((c) => "coin/" + c.sembol === sonYol)?.seri;
function grafik() {
  const k = document.getElementById("grafik"), s = seriAl(); if (!k || !s) return; ciz(k, s, ayar.ayrinti ? ayar.katman : "sade", secili, fiyat, !ayar.ayrinti); const i = secili ?? s.i, m = s.m;
  document.getElementById("okuma").textContent = secili === null ? "Bir saatin fiyatını görmek için grafiğe dokun." : `${tazelik(m.t[i], 0).metin}: en düşük ${fiyat(m.l[i])}, en yüksek ${fiyat(m.h[i])}, kapanış ${fiyat(m.c[i])}.${ayar.ayrinti ? ` RSI ${ondalik(s.s1.rsi[i], 0)}.` : ""}`;
}
async function ekBilgi(sembol) { // fonlama ve açık pozisyon yalnızca coin sayfası açılınca istenir
  if (ek.has(sembol) || !seriAl()) return; ek.set(sembol, {});
  const [f, a] = await Promise.allSettled([api.fonlama(), api.acikPozisyon(sembol)]);
  if (f.status === "rejected" && a.status === "rejected") { ek.delete(sembol); return; }
  ek.set(sembol, { fonlama: f.value?.get(sembol), acik: a.value ? { metin: para(a.value.deger), degisim: a.value.degisim } : null }); if (sonYol === "coin/" + sembol) goster();
}
sayfa.addEventListener("click", (e) => {
  const b = e.target.closest("[data-is]"); if (!b) return; const { is, deger } = b.dataset;
  if (is === "yenile") return void hesapla(); if (is === "geri") return;
  if (is === "yildiz") ayar.yildiz = ayar.yildiz.includes(deger) ? ayar.yildiz.filter((x) => x !== deger) : [...ayar.yildiz, deger]; else if (is === "ayrinti") ayar.ayrinti = !ayar.ayrinti; else ayar[is] = is === "kaldirac" ? Number(deger) : deger;
  depo.yaz("coinradar.ayar", JSON.stringify(ayar)); goster();
});
for (const t of ["pointerdown", "pointermove"]) sayfa.addEventListener(t, (e) => { if (e.target.id !== "grafik" || (t === "pointermove" && e.pointerType === "mouse" && !e.buttons)) return; const s = seriAl(), i = s && bul(e.target, s, e.clientX - e.target.getBoundingClientRect().left); if (s && i !== secili) { secili = i; grafik(); } });
addEventListener("hashchange", goster); let genislik = innerWidth; addEventListener("resize", () => { if (innerWidth !== genislik) { genislik = innerWidth; grafik(); } }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", grafik);

async function hesapla() {
  if (mesgul || !tablo) return; mesgul = true; biten = [0, 50]; sonDeneme = Date.now(); goster();
  try {
    let son = 0; const y = await tara({ api, ilerleme: (a, b) => { biten = [a, b]; if (sonYol === "" && Date.now() - son > 250) { son = Date.now(); const p = document.querySelector(".ilerle .dolu"), d = document.querySelector(".yenile"); if (p) p.setAttribute("width", `${Math.round((a / b) * 100)}%`); if (d) d.textContent = `${a} / ${b} coin`; } } });
    saatFarki = y.simdi - Date.now(); tekrar = y.saat === sonuc?.saat ? tekrar + 1 : 0; sonuc = y; hata = null; ek.clear(); secili = null;
    depo.yaz("coinradar.son", JSON.stringify({ ...y, coinler: y.coinler.map(({ seri, ...c }) => c) })); karne.kaydet(y, tablo);
    karne.tamamla((s, bas) => api.mumlar(s, "1h", 500, { bas, simdi: simdi() }), simdi()).then(() => { if (sonYol === "karne") goster(); });
  } catch (e) { hata = HATA[e?.tur] ? e.tur : "ic"; if (hata === "ic") console.error(e); }
  mesgul = false; goster();
}
const eskiMi = () => !!sonuc && tazelik(sonuc.saat, simdi()).eski;
function kontrol() {
  if (document.hidden || mesgul || !tablo) return;
  if (hesapGerek({ sonuc, hata, simdi: simdi(), gecen: Date.now() - sonDeneme, tekrar })) hesapla(); else if (eskiMi() !== eskiGorunen) goster();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (hata || (sonuc && yeniSaatVar(sonuc.saat, simdi()))) sonDeneme = 0; kontrol(); } }); addEventListener("online", () => { sonDeneme = 0; kontrol(); }); setInterval(kontrol, 5000);

try { tablo = await (await fetch("tablo.json")).json(); goster(); hesapla(); } catch (e) { console.error(e); sayfa.innerHTML = `<p class="bos">Ölçüm dosyası açılamadı. Sayfayı kapatıp yeniden aç.</p>`; }
navigator.storage?.persist?.().catch(() => {}); navigator.serviceWorker?.register("sw.js").catch(() => {});
