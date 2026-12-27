import { SAAT } from "./gostergeler.js"; import { KALDIRACLAR, uzaklik, silinmeBul, aralikBul } from "./olasilik.js"; import { gorunum, GUCLU } from "./oylar.js"; import { SURELER } from "./sonuc.js";
import { binanceKur, COIN_SAYISI } from "./binance.js"; import { saklayarak, telefonDeposu } from "./mumdepo.js"; import { ara } from "./arama.js"; import { dominansGetir, dominansYon, totalYon, totalDegisim, ESKI } from "./dominans.js"; import { tara } from "./tarama.js"; import { karneKur } from "./karne.js"; import { tazelik, yeniSaatVar, hesapGerek } from "./tazelik.js";
import { yorumla, yonsuz } from "./yorumlar.js"; import { ciz, bul, KATMANLAR } from "./grafik.js"; import { yuzde, fiyat, tam, ondalik, para, kisaPara, kaci, guvenli } from "./bicim.js";

const depo = { oku(k) { try { return localStorage.getItem(k); } catch { return null; } }, yaz(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const okuJson = (k, yoksa) => { try { return JSON.parse(depo.oku(k)) ?? yoksa; } catch { return yoksa; } };
const sayfa = document.getElementById("sayfa"), api = saklayarak(binanceKur(), telefonDeposu()), karne = karneKur(depo);
const SIRALAR = ["hacim", "coin", "simdi", "4", "10"], ayar = { sira: "simdi", yildiz: [], katman: "bollinger", ayrinti: false, ...okuJson("coinradar.ayar", {}) };
if (ayar.duzen !== 2) { ayar.sira = "simdi"; ayar.duzen = 2; } // 26 Aralık 2026: liste artık yükseliş gösteren gösterge sayısına göre açılır
if (!SIRALAR.includes(ayar.sira)) ayar.sira = "simdi"; if (!Array.isArray(ayar.yildiz)) ayar.yildiz = []; if (!KATMANLAR[ayar.katman] || ayar.katman === "sade") ayar.katman = "bollinger";
let tablo = null, sonuc = okuJson("coinradar.son", null), hata = null, mesgul = false, biten = [0, COIN_SAYISI], aranan = "", saatFarki = 0, sonDeneme = 0, tekrar = 0, eskiGorunen = false, secili = null; const ek = new Map(), acikGrup = new Set();
if (!Array.isArray(sonuc?.coinler) || !sonuc.saat) sonuc = null;
let dominans = okuJson("coinradar.dominans", null), dominansDeneme = 0, enYeni = false; if (!dominans?.usdt?.simdi || !dominans.btc?.simdi || !dominans.total2?.simdi || !dominans.total3?.simdi || !dominans.zaman) dominans = null;
const simdi = () => Date.now() + saatFarki;
const YON = { 1: ["art", "▲", "Yükseliş"], "-1": ["eks", "▼", "Düşüş"], 0: ["ikincil", "–", "Kararsız"] };
const okYaz = (yon, sinif = "") => { const [r, im, ad] = YON[yon]; return `<span class="ok ${r} ${sinif}"><span class="im" aria-hidden="true">${im}</span>${ad}</span>`; };
const guclu = (c) => c.durum === "tamam" && c.yukari >= GUCLU;
const n100 = (x) => kaci(Math.round(x * 100));
// Yazı turaya 3 puandan yakınsa öyle yazılır; ölçüm yenilenince cümle kendiliğinden değişir.
const tutma = () => { const q = SURELER.map((h) => tablo.ufuk[h].hepsi), o = q.reduce((a, x) => a + x.oran * x.ornek, 0) / q.reduce((a, x) => a + x.ornek, 0); return `Geçmişte 100 okun ${n100(o)} tutmuş${Math.abs(o - 0.5) < 0.03 ? ", yani yazı tura gibi" : ""}.`; };
const silinmeYaz = (c, v, k) => { const s = silinmeBul(tablo, v, k, c.atrOrani), o = s ? s.oran : tablo.silinmeOrtalama[v][k]; return `${s ? "" : "ort. "}100'de ${o < 0.005 ? "1'den az" : Math.round(o * 100)}`; };
const degisimYaz = (x) => `<span class="${x < 0 ? "eks" : "art"}">${yuzde(x, 1, true)}</span>`;
const HATA = { ag: "Binance'e ulaşılamadı. İnternet bağlantısını kontrol et, bir dakika içinde kendiliğinden yeniden denenir.", engel: "Binance bu ağdan erişime izin vermiyor. Wi-Fi ile mobil veri arasında geçiş yapmak işe yarayabilir.", sinir: "Binance çok sık istek geldiğini söylüyor. Bir dakika içinde kendiliğinden yeniden denenir.", istek: "Binance beklenmeyen bir yanıt verdi. Bir dakika içinde yeniden denenir.", ic: "Hesaplama sırasında bir sorun çıktı. Sayfayı kapatıp yeniden aç." };

const dugmeler = (ad, tur, secenek, deger, sinif = "") => `<div class="parca ${sinif}" role="group" aria-label="${ad}">${secenek.map(([v, t]) => `<button data-is="${tur}" data-deger="${v}" aria-pressed="${v === deger}">${t}</button>`).join("")}</div>`;
function durumlar() {
  let y = ""; const z = sonuc && tazelik(sonuc.saat, simdi());
  if (hata) y += `<p class="uyari" role="alert">${HATA[hata] ?? HATA.ag}${sonuc ? ` Ekrandakiler ${z.metin} hesabı.` : ""}</p>`; else if (z?.eski) y += `<p class="uyari" role="status">Bu sayılar eski: ${z.metin} hesabı. ${mesgul ? "Yenisi hazırlanıyor." : "Yenilemek için yukarıdaki düğmeye bas."}</p>`;
  if (!karne.ozet().yazildi) y += `<p class="uyari">Telefonda yer kalmadığı için karne kaydedilemiyor.</p>`; return y;
}
const ilerle = () => (mesgul ? `<svg class="ilerle" role="img" aria-label="${biten[1]} coinin ${biten[0]} tanesi hesaplandı"><rect class="iz-zemin" width="100%" height="4" rx="2"/><rect class="dolu" width="${Math.max(2, (biten[0] / biten[1]) * 100).toFixed(0)}%" height="4" rx="2"/></svg>` : "");

function sirali() {
  const p = (sure) => (c) => { const g = gorunum(c.oylar, sure); return g.yukari / g.n; }, v = { simdi: p(null), 4: p(4), 10: p(10) }[ayar.sira], yil = new Set(ayar.yildiz), d = { tamam: 0, bekliyor: ayar.sira === "hacim" ? 0 : 1, kisa: 2, hata: 3 };
  return [...sonuc.coinler].map((c, i) => [c, i]).sort(([a, i], [b, j]) => yil.has(b.sembol) - yil.has(a.sembol) || guclu(b) - guclu(a) || d[a.durum] - d[b.durum] || (ayar.sira === "coin" ? a.ad.localeCompare(b.ad, "tr") : v && a.durum === "tamam" ? v(b) - v(a) : 0) || i - j).map(([c]) => c);
}
function satir(c) {
  const yil = `${ayar.yildiz.includes(c.sembol) ? "★ " : ""}${guclu(c) ? "🚀 " : ""}`, ad = guvenli(c.ad), bas = `<span class="coin"><b>${yil}${ad}</b>${Number.isFinite(c.fiyat) ? `<span class="ikincil">${fiyat(c.fiyat)}</span>${Number.isFinite(c.degisim) ? degisimYaz(c.degisim) : ""}` : ""}</span>`;
  if (c.durum !== "tamam") return `<li><div class="satir izgara">${bas}<span class="ikincil kucuk">${{ kisa: "Geçmişi kısa, hesaplanamıyor", bekliyor: "Hesaplanıyor" }[c.durum] ?? "Verisi gelmedi"}</span></div></li>`;
  const y = [null, ...SURELER].map((h) => gorunum(c.oylar, h).yon), et = `${ad}. ${guclu(c) ? `28 göstergeden ${kaci(c.yukari)} yükseliş gösteriyor. ` : ""}Şu an ${YON[y[0]][2]}. Sonraki 4 saat ${YON[y[1]][2]}. Sonraki 10 saat ${YON[y[2]][2]}.`;
  return `<li><a class="satir izgara" href="#/coin/${encodeURIComponent(c.sembol)}" aria-label="${et}">${bas}${y.map((x, i) => (i === 0 && guclu(c) ? `<span>${okYaz(x)}<span class="sayi28">28'de ${c.yukari}</span></span>` : okYaz(x))).join("")}</a></li>`;
}
// Liste iki parça çizilir: arama kutusu arada yerinde kalır, yoksa her yenilemede klavye kapanır.
const LISTE = `<div id="liste-ust"></div><form class="ara" role="search" hidden><input id="ara" type="search" placeholder="Coin ara, örneğin BTC" aria-label="Coin ara" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button type="button" data-is="temizle" hidden>Temizle</button></form><div id="liste-alt"></div>`;
function listeCiz() {
  if (!document.getElementById("liste-alt")) { sayfa.innerHTML = LISTE; document.getElementById("ara").value = aranan; }
  document.getElementById("liste-ust").innerHTML = listeUst(); document.querySelector(".ara").hidden = !sonuc; listeAltCiz();
}
function listeAltCiz() { document.querySelector("[data-is=temizle]").hidden = !aranan; document.getElementById("liste-alt").innerHTML = listeAlt(); }
function listeUst() {
  const z = sonuc && tazelik(sonuc.saat, simdi()), sira = sonuc && sonuc.saat + SAAT > simdi() ? tazelik(sonuc.saat + SAAT, simdi()).metin : null; // göstergeler saat başı değişir: Yenile'ye aynı saatte basınca bunun en yenisi olduğu söylenir
  return `<header class="ust"><div class="ust-satir"><h1>Coin Radar</h1><button class="yenile" data-is="yenile"${mesgul ? " disabled" : ""}>${mesgul ? `${biten[0]} / ${biten[1]} coin` : "Yenile"}</button></div>
    <p class="ikincil kucuk">${!z ? "İlk hesap yapılıyor" : !sira ? `Son hesap ${z.metin}` : enYeni ? `En yenisi bu: ${z.metin} hesabı. Sıradaki ${sira}.` : `Son hesap ${z.metin}, sıradaki ${sira}`}</p>${ilerle()}</header>${durumlar()}`;
}
function dominansBolumu() {
  if (!dominans || simdi() - dominans.zaman > ESKI) return "";
  const t = tablo.dominans, satir = (ad, x, cumle) => { const y = dominansYon(x); return `<div class="gosterge"><b>${ad} ${yuzde(x.simdi / 100, 2)}</b><span class="yon">${{ 1: "▲ yükseliyor", "-1": "▼ düşüyor", 0: "– pek değişmedi" }[y]}</span><p>${y ? `Böyle günlerde ${cumle[y]}` : `24 saat önce ${yuzde(x.once / 100, 2)}.`}</p></div>`; };
  return `<section class="bolum dominans" aria-label="Dominans ve toplam piyasa">${satir("Dolar dominansı", dominans.usdt, { 1: `100 coinin ${n100(t.usdtArtarkenDusen.oran)} düşmüş.`, "-1": `100 coinin ${n100(t.usdtDuserkenYukselen.oran)} yükselmiş.` })}
    ${satir("BTC dominansı", dominans.btc, { 1: `100 coinin ${n100(t.btcArtarkenKotu.oran)} BTC'den kötü gitmiş.`, "-1": `100 coinin ${n100(t.btcDuserkenIyi.oran)} BTC'den iyi gitmiş.` })}
    ${[["TOTAL2", dominans.total2], ["TOTAL3", dominans.total3]].map(([ad, x]) => `<div class="gosterge total"><b>${ad} ${kisaPara(x.simdi)}</b><span class="yon">${{ 1: "▲ ", "-1": "▼ ", 0: "" }[totalYon(x)]}${yuzde(totalDegisim(x), 1, true)}</span></div>`).join("")}
    <p class="ikincil kucuk">Son 24 saate göre, sonrasını göstermez. CoinGecko, ${tazelik(dominans.zaman, simdi()).metin}.</p></section>`;
}
async function dominansTazele(enAz = 10 * 60000) { // alınamazsa eskisi süresi dolana kadar kalır, liste bundan etkilenmez
  if (!tablo || Date.now() - dominansDeneme < enAz) return; dominansDeneme = Date.now();
  try { dominans = await dominansGetir(); depo.yaz("coinradar.dominans", JSON.stringify(dominans)); if (sonYol === "" && sonuc) listeAltCiz(); } catch (e) { console.warn("dominans alınamadı:", e.message); }
}
function listeAlt() {
  if (!sonuc) return hata ? "" : `<p class="bos">${COIN_SAYISI} coin hesaplanıyor. İlk açılış biraz uzun sürer, sonrakiler daha kısa.</p>`;
  const b = (k, t) => `<button data-is="sira" data-deger="${k}" aria-pressed="${ayar.sira === k}">${t}</button>`, metin = aranan.trim(), satirlar = ara(sirali(), metin), hacim = ayar.sira === "hacim", g = tablo.guclu;
  if (!satirlar.length) return `<p class="bos" role="status">İlk ${sonuc.coinler.length} coin içinde "${guvenli(metin)}" bulunamadı. Coinin Binance'teki kısa adını yazmayı dene, örneğin Bitcoin için BTC.</p>`;
  return `${metin ? `<p class="gizli" role="status">${satirlar.length} coin bulundu</p>` : `${dominansBolumu()}<section class="bolum anlat"><p>${tutma()}</p><p>${sonuc.coinler.some(guclu) ? `🚀 28 göstergenin en az ${kaci(GUCLU)} yükseliş gösteriyor. Geçmişte böyle 100 coinin ${n100(g[4].oran)} 4 saat sonra yükselmiş.` : `Şu an 28 göstergenin en az ${kaci(GUCLU)} yükseliş gösteren coin yok.`}</p>
    <p class="ikincil">${{ hacim: "Hacme göre sıralı.", coin: "Ada göre sıralı.", simdi: "Yükselişe göre sıralı." }[ayar.sira] ?? `Sonraki ${ayar.sira} saate göre sıralı.`} <button class="bag" data-is="sira" data-deger="${hacim ? "simdi" : "hacim"}">${hacim ? "Yükselişe göre sırala" : "Hacme göre sırala"}</button></p></section>`}
    <section class="liste" aria-label="Coinler"><div class="izgara basliklar">${b("coin", "Coin")}${b("simdi", "Şu an")}${b("4", "Sonraki<br>4 saat")}${b("10", "Sonraki<br>10 saat")}</div><ul>${satirlar.map(satir).join("")}</ul></section>`;
}

function coinSayfasi(sembol) {
  const c = sonuc?.coinler.find((x) => x.sembol === sembol), geri = `<a class="geri" href="#/" data-is="geri"><svg viewBox="0 0 11 18" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg>Liste</a>`;
  if (!c) return `<header class="ust">${geri}</header>${durumlar()}<p class="bos">${sonuc ? `Bu coin şu an ilk ${sonuc.coinler.length} içinde değil.` : "Hesaplanıyor."}</p>`;
  const y = ayar.yildiz.includes(sembol), ust = `<header class="ust"><div class="ust-satir">${geri}<button class="yildiz" data-is="yildiz" data-deger="${guvenli(sembol)}" aria-pressed="${y}" aria-label="${y ? "Üste sabitlemeyi kaldır" : "Listenin üstüne sabitle"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z"/></svg></button></div>
    <div class="ust-satir"><h1>${guvenli(c.ad)}${guclu(c) ? " 🚀" : ""}</h1><p><span class="rakam buyuk">${fiyat(c.fiyat)}</span></p></div>${Number.isFinite(c.fiyat) ? `<div class="ust-satir kucuk ikincil"><span>${tazelik(sonuc.saat, simdi()).metin} kapanışı, dolar</span><span>24 saatte ${Number.isFinite(c.degisim) ? degisimYaz(c.degisim) : "–"}</span></div>` : ""}</header>${durumlar()}`;
  if (c.durum !== "tamam") return ust + `<p class="bos">${c.durum === "kisa" ? "Bu coin yeni listelenmiş. Göstergeler en az 250 saatlik geçmiş ister, o yüzden sayı yazılmıyor." : c.durum === "bekliyor" ? "Bu coin hesaplanıyor, birazdan gelir." : "Bu coinin verisi son denemede gelmedi."}</p>`;
  const sr = c.seri, genel = gorunum(c.oylar), GRUP = { 4: "Sonraki 4 saat için bakılanlar", 10: "Sonraki 10 saat için bakılanlar", 24: "Günlük grafik" };
  const dagilim = (g) => (g.yukari === g.n || !g.yukari ? `${g.n} göstergenin hepsi ${g.yukari ? "yükseliş" : "düşüş"} gösteriyor.` : g.yon === -1 ? `${g.n} göstergeden ${kaci(g.n - g.yukari)} düşüş, ${kaci(g.yukari)} yükseliş gösteriyor.` : `${g.n} göstergeden ${kaci(g.yukari)} yükseliş, ${kaci(g.n - g.yukari)} düşüş gösteriyor.`);
  const sureSatiri = (h) => { const g = gorunum(c.oylar, h), a = aralikBul(tablo, h, c.fiyat, c.atrOrani); return `<div>${okYaz(g.yon, "iri")}<div><h2>Sonraki ${h} saat</h2><p>${dagilim(g)}</p>${a ? `<p class="aralik">${h} saat sonra beklenen fiyat <b class="rakam">${fiyat(a[0])}</b> ile <b class="rakam">${fiyat(a[1])}</b> arası.</p>` : ""}</div></div>`; };
  return ust + `<section class="bolum ozet"><div>${okYaz(genel.yon, "iri")}<div><h2>Şu an</h2><p>${dagilim(genel)}</p></div></div>${SURELER.map(sureSatiri).join("")}</section>
  <section class="bolum anlat"><p><b>Oklar:</b> ${tutma()}</p>${SURELER.every((h) => tablo.ufuk[h].carpan) ? "<p><b>Fiyat aralığı:</b> 100 seferin 80'inde fiyat bu aralıkta kalmış.</p>" : ""}</section>
  ${sr ? `<section class="bolum"><h2>Son 3 gün</h2>${ayar.ayrinti ? dugmeler("Grafik üstünde göster", "katman", Object.entries(KATMANLAR).filter(([a]) => a !== "sade").map(([a, v]) => [a, v[0]]), ayar.katman) : ""}<div class="grafik-kutu${ayar.ayrinti ? "" : " kisa"}"><canvas id="grafik" role="img" aria-label="${guvenli(c.ad)} saatlik fiyat grafiği"></canvas></div><p class="okuma" id="okuma" aria-live="off"></p>
    ${ayar.ayrinti ? `<div class="anahtar">${KATMANLAR[ayar.katman][1].map(([t, n]) => `<span><svg aria-hidden="true"><rect class="k${n}" width="18" height="4" y="2" rx="2"/></svg>${t}</span>`).join("")}<span>MACD bölümünde <svg aria-hidden="true"><rect class="k1" width="18" height="4" y="2" rx="2"/></svg>MACD, <svg aria-hidden="true"><rect class="k2" width="18" height="4" y="2" rx="2"/></svg>sinyal.</span></div>` : ""}
    <button class="bag genis" data-is="ayrinti">${ayar.ayrinti ? "Sade grafiğe dön" : "Grafikte göstergeleri göster"}</button></section>
  <section class="bolum"><h2>Göstergeler ne diyor</h2>${yorumla(c).map((gr) => { const a = gr.satirlar.filter((x) => x.yukari).length, e = gr.satirlar.filter((x) => x.yukari === false).length; return `<details class="grup" data-grup="${gr.sure}"${acikGrup.has(String(gr.sure)) ? " open" : ""}><summary><b>${GRUP[gr.sure]}</b><span><span class="art">▲ ${a}</span> <span class="eks">▼ ${e}</span></span></summary>${gr.satirlar.map((x) => `<div class="gosterge"><b>${x.ad}</b>${x.yukari === null ? "" : `<span class="yon ${x.yukari ? "art" : "eks"}">${x.yukari ? "▲ yükseliş" : "▼ düşüş"}</span>`}<p>${x.cumle}</p></div>`).join("")}</details>`; }).join("")}
    <details class="grup" data-grup="diger"${acikGrup.has("diger") ? " open" : ""}><summary><b>Diğer bilgiler</b></summary>${yonsuz(c, sonuc.piyasa, ek.get(sembol)).map((x) => `<div class="gosterge"><b>${x.ad}</b><p>${x.cumle}</p></div>`).join("")}</details></section>` : `<p class="bos">Grafik ve yorumlar yeni hesap bitince gelir.</p>`}
  <section class="bolum"><details class="grup" data-grup="kaldirac"${acikGrup.has("kaldirac") ? " open" : ""}><summary><b>Kaldıraçla girersen</b></summary><p class="ikincil kucuk">Fiyat buradaki seviyeye gelirse koyduğun paranın tamamı gider. Altındaki sayı, bunun 24 saat içinde 100 seferin kaçında olduğu.</p>
    <table class="tablo"><thead><tr><th scope="col">Kaldıraç</th><th scope="col">Yükselişe girersen</th><th scope="col">Düşüşe girersen</th></tr></thead><tbody>${KALDIRACLAR.map((k) => `<tr><td class="rakam">${k}x</td>${[1, -1].map((v) => `<td><span class="rakam">${fiyat(c.fiyat * (1 - v * uzaklik(k)))}</span><span class="alt-sayi">${silinmeYaz(c, v, k)}</span></td>`).join("")}</tr>`).join("")}</tbody></table>
    <p class="kucuk ikincil not-ust">Fiyatlar yaklaşıktır, Binance'teki teminat ayarına göre değişir. "ort." yazan sayı bu coine özel değil, bütün coinlerin ortalaması.</p></details></section>`;
}
function karneSayfasi() {
  const o = karne.ozet(), t = (h) => { const q = o.sureler[h], sat = [["▲ Yükseliş", q.yukselis], ["▼ Düşüş", q.dusus], ["Fiyat aralığı", q.aralik]].filter(([, x]) => x[0]); return sat.length ? `<section class="bolum"><h2>${h} saatlik</h2><table class="tablo"><thead><tr><th scope="col">Uygulama ne dedi</th><th scope="col">Kaç kez</th><th scope="col">Kaçı tuttu</th></tr></thead><tbody>${sat.map(([ad, [n, k]]) => `<tr><td>${ad}</td><td class="rakam">${tam(n)}</td><td class="rakam">${tam(k)} (${yuzde(k / n)})</td></tr>`).join("")}</tbody></table></section>` : ""; };
  return `<header class="ust"><h1>Karne</h1><p class="ikincil kucuk">Uygulama ne dedi, sonra ne oldu</p></header>
    ${o.kapanan ? SURELER.map(t).join("") + `<p class="not">${tam(o.bekleyen)} tahmin süresinin dolmasını bekliyor.${o.kayip ? ` ${tam(o.kayip)} tahminin verisi bulunamadı.` : ""} Yazı tura atsan yarısı tutardı. Birkaç günlük karneden sonuç çıkarmamak gerekir.</p>` : `<p class="bos">${o.bekleyen ? `${tam(o.bekleyen)} tahmin kaydedildi. ` : ""}İlk sonuçlar 4 saat sonra, sayfa açıldığında gelir.</p>`}`;
}
function nasilSayfasi() {
  const t = (s) => new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(s)), u = tablo.ufuk;
  return `<header class="ust"><h1>Nasıl okunur</h1></header>
  <section class="bolum yazi"><h2>Oklar</h2><p>RSI, MACD, Bollinger gibi 28 gösterge var. Her biri yukarı ya da aşağı diyor, çoğunluk ne diyorsa o yazıyor. İkiye yakın bölünmüşlerse "Kararsız" yazıyor.</p>
    <p><b>Şu an:</b> 28 göstergenin hepsi.</p><p><b>Sonraki 4 saat:</b> çabuk değişen 14 gösterge.</p><p><b>Sonraki 10 saat:</b> daha yavaş değişen 10 gösterge.</p>
    <p><b>🚀 işareti:</b> 28 göstergenin en az ${kaci(GUCLU)} yükseliş gösteriyor, yani coin şu an güçlü. Yükseleceği anlamına gelmez: geçmişte böyle 100 coinin ${n100(tablo.guclu[4].oran)} 4 saat sonra, ${n100(tablo.guclu[10].oran)} 10 saat sonra yükselmiş. Bütün coinlerde bu sayı ${Math.round(tablo.guclu[4].herZaman * 100)} ve ${Math.round(tablo.guclu[10].herZaman * 100)}.</p></section>
  <section class="bolum yazi"><h2>Oklar ne kadar tutuyor</h2><p>${tutma()}</p><table class="tablo"><thead><tr><th scope="col">100 okun kaçı tutmuş</th>${SURELER.map((h) => `<th scope="col">${h} saat</th>`).join("")}</tr></thead><tbody>${[["▲ Yükseliş", "yukselis"], ["▼ Düşüş", "dusus"]].map(([ad, k]) => `<tr><td>${ad}</td>${SURELER.map((h) => `<td class="rakam">${Math.round(u[h][k].oran * 100)}</td>`).join("")}</tr>`).join("")}</tbody></table></section>
  <section class="bolum yazi"><h2>Beklenen fiyat</h2><p>Coinin son günlerde ne kadar oynadığına bakarak hesaplanır. 100 seferin 80'inde fiyat süre sonunda bu aralıkta kalmış, 20'sinde dışına çıkmış.</p></section>
  <section class="bolum yazi"><h2>Ne zaman yenilenir</h2><p>Göstergeler ve listedeki fiyatlar saatte bir değişir, çünkü her saatin kapanış fiyatıyla hesaplanır. Saat 12.50'de Yenile'ye bassan da 12.00 hesabını görürsün, yenisi 13.00'ten hemen sonra gelir. Sayfa açıksa kendiliğinden yenilenir.</p><p>Dominans ve TOTAL daha sık yenilenir, hangi saate ait olduğu altında yazar.</p></section>
  <section class="bolum yazi"><h2>Dominans ve TOTAL</h2><p><b>Dolar dominansı:</b> USDT'nin bütün kripto piyasası içindeki payı.</p><p><b>BTC dominansı:</b> BTC'nin payı. Her site piyasayı biraz farklı topladığı için sayılar başka yerde az farklı çıkabilir.</p>
    <p><b>TOTAL2:</b> BTC dışındaki bütün coinlerin toplam değeri. <b>TOTAL3:</b> BTC ve ETH dışındakilerin. İkisinde de USDT gibi dolar coinleri var.</p>
    <table class="tablo"><thead><tr><th scope="col">Son 24 saatte</th><th scope="col">100 coinin kaçı</th></tr></thead><tbody>${[["Dolar dominansı yükselirken düşen", "usdtArtarkenDusen"], ["Dolar dominansı düşerken yükselen", "usdtDuserkenYukselen"], ["BTC dominansı yükselirken BTC'den kötü giden", "btcArtarkenKotu"], ["BTC dominansı düşerken BTC'den iyi giden", "btcDuserkenIyi"], ["TOTAL2 yükselirken yükselen", "total2ArtarkenYukselen"], ["TOTAL2 düşerken düşen", "total2DuserkenDusen"], ["TOTAL3 yükselirken yükselen", "total3ArtarkenYukselen"], ["TOTAL3 düşerken düşen", "total3DuserkenDusen"]].map(([ad, k]) => `<tr><td>${ad}</td><td class="rakam">${Math.round(tablo.dominans[k].oran * 100)}</td></tr>`).join("")}</tbody></table>
    <p class="not-ust">Bunlar olanı anlatır, olacağı göstermez. Coinler düşünce doların payı kendiliğinden büyür. Dolar dominansı yükseldikten sonraki 4 saatte 100 coinin ${n100(tablo.dominans.usdtArttiktanSonraDusen4.oran)}, 10 saatte ${n100(tablo.dominans.usdtArttiktanSonraDusen10.oran)} düşmüş, yani yazı tura gibi. TOTAL2 yükseldikten sonraki 4 saatte 100 coinin ${n100(tablo.dominans.total2ArttiktanSonraYukselen4.oran)}, TOTAL3 yükseldikten sonra ${n100(tablo.dominans.total3ArttiktanSonraYukselen4.oran)} yükselmiş.</p></section>
  <section class="bolum yazi"><h2>Nereden geliyor</h2><p>${tablo.coin} coinin ${t(tablo.veriBas)} ile ${t(tablo.veriSon)} arasındaki saatlik Binance vadeli fiyatlarından ölçüldü.</p><p>Geçmişte olan, gelecekte olacağın garantisi değildir. Uygulama işlem açmaz, yatırım tavsiyesi vermez.</p></section>`;
}

let sonYol = null;
function goster() {
  if (!tablo) return; eskiGorunen = eskiMi(); const yol = decodeURIComponent(location.hash.slice(2) || ""), coin = yol.startsWith("coin/") ? yol.slice(5) : null, sekme = coin ? "liste" : yol === "karne" ? "karne" : yol === "nasil" ? "nasil" : "liste";
  const odak = document.activeElement?.dataset?.is ? [document.activeElement.dataset.is, document.activeElement.dataset.deger] : null, y = yol === sonYol ? scrollY : yol === "" ? listeYeri : 0; if (yol !== sonYol) { secili = null; acikGrup.clear(); }
  if (!coin && sekme === "liste") listeCiz(); else sayfa.innerHTML = coin ? coinSayfasi(coin) : sekme === "karne" ? karneSayfasi() : nasilSayfasi();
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
  if (is === "yenile") { dominansTazele(60000); return void hesapla(true); } if (is === "geri") return; if (is === "temizle") { const k = document.getElementById("ara"); k.value = ""; k.focus(); return void araDegisti(""); }
  if (is === "yildiz") ayar.yildiz = ayar.yildiz.includes(deger) ? ayar.yildiz.filter((x) => x !== deger) : [...ayar.yildiz, deger]; else if (is === "ayrinti") ayar.ayrinti = !ayar.ayrinti; else ayar[is] = deger;
  depo.yaz("coinradar.ayar", JSON.stringify(ayar)); goster();
});
function araDegisti(metin) { // sonuçlar hep baştan görünsün: liste aşağı kaydırılmışsa arama kutusunun hizasına dönülür
  aranan = metin; listeAltCiz(); const y = document.getElementById("liste-ust").offsetHeight; if (scrollY > y) scrollTo(0, y);
}
sayfa.addEventListener("input", (e) => { if (e.target.id === "ara") araDegisti(e.target.value); });
sayfa.addEventListener("submit", (e) => { e.preventDefault(); document.activeElement?.blur(); }); // klavyedeki Ara tuşu klavyeyi kapatır
for (const t of ["pointerdown", "pointermove"]) sayfa.addEventListener(t, (e) => { if (e.target.id !== "grafik" || (t === "pointermove" && e.pointerType === "mouse" && !e.buttons)) return; const s = seriAl(), i = s && bul(e.target, s, e.clientX - e.target.getBoundingClientRect().left); if (s && i !== secili) { secili = i; grafik(); } });
addEventListener("hashchange", goster); let genislik = innerWidth; addEventListener("resize", () => { if (innerWidth !== genislik) { genislik = innerWidth; grafik(); } }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", grafik);

async function hesapla(elle = false) {
  if (mesgul || !tablo) return; mesgul = true; enYeni = false; const once = sonuc?.saat; biten = [0, COIN_SAYISI]; sonDeneme = Date.now(); goster();
  try {
    let son = 0; const y = await tara({ api, ilerleme: (a, b) => { biten = [a, b]; if (sonYol === "" && Date.now() - son > 250) { son = Date.now(); const p = document.querySelector(".ilerle .dolu"), d = document.querySelector(".yenile"); if (p) p.setAttribute("width", `${Math.round((a / b) * 100)}%`); if (d) d.textContent = `${a} / ${b} coin`; } }, ilkHazir: (ilk) => { if (sonuc?.saat === ilk.saat && sonuc.coinler.some((c) => c.seri)) return; saatFarki = ilk.simdi - Date.now(); sonuc = ilk; hata = null; secili = null; ek.clear(); goster(); } });
    saatFarki = y.simdi - Date.now(); tekrar = y.saat === sonuc?.saat ? tekrar + 1 : 0; sonuc = y; hata = null; ek.clear(); secili = null;
    depo.yaz("coinradar.son", JSON.stringify({ ...y, coinler: y.coinler.map(({ seri, ...c }) => c) })); karne.kaydet(y, tablo);
    karne.tamamla((s, bas, son) => { const m = y.coinler.find((c) => c.sembol === s)?.seri?.m; return m && m.t[0] <= bas && m.t.at(-1) >= son ? m : api.mumlar(s, "1h", 499, { bas, simdi: simdi() }); }, simdi()).then(() => { if (sonYol === "karne") goster(); });
  } catch (e) { hata = HATA[e?.tur] ? e.tur : "ic"; if (hata === "ic") console.error(e); }
  enYeni = elle && !hata && sonuc?.saat === once; mesgul = false; goster();
}
const eskiMi = () => !!sonuc && tazelik(sonuc.saat, simdi()).eski;
function kontrol() {
  if (document.hidden || !tablo) return; dominansTazele(); if (mesgul) return;
  if (hesapGerek({ sonuc, hata, simdi: simdi(), gecen: Date.now() - sonDeneme, tekrar })) hesapla(); else if (eskiMi() !== eskiGorunen) goster();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (hata || (sonuc && yeniSaatVar(sonuc.saat, simdi()))) sonDeneme = 0; kontrol(); } }); addEventListener("online", () => { sonDeneme = 0; kontrol(); }); setInterval(kontrol, 5000);

try { tablo = await (await fetch("tablo.json")).json(); goster(); dominansTazele(); hesapla(); } catch (e) { console.error(e); sayfa.innerHTML = `<p class="bos">Ölçüm dosyası açılamadı. Sayfayı kapatıp yeniden aç.</p>`; }
navigator.storage?.persist?.().catch(() => {}); navigator.serviceWorker?.register("sw.js").catch(() => {});
