import { SAAT } from "./gostergeler.js"; import { OYLAR } from "./oylar.js"; import { KALDIRACLAR, uzaklik, guvenBul, silinmeBul } from "./olasilik.js";
import { binanceKur } from "./binance.js"; import { tara } from "./tarama.js"; import { karneKur } from "./karne.js"; import { tazelik, yeniSaatVar, hesapGerek } from "./tazelik.js";
import { yorumla, yonsuz } from "./yorumlar.js"; import { ciz, bul, KATMANLAR } from "./grafik.js"; import { yuzde, fiyat, tam, ondalik, para, guvenli } from "./bicim.js";

const depo = { oku(k) { try { return localStorage.getItem(k); } catch { return null; } }, yaz(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const okuJson = (k, yoksa) => { try { return JSON.parse(depo.oku(k)) ?? yoksa; } catch { return yoksa; } };
const sayfa = document.getElementById("sayfa"), api = binanceKur(), karne = karneKur(depo);
const ayar = { yon: 1, kaldirac: 10, sira: "uyum", yildiz: [], katman: "bollinger", ...okuJson("coinradar.ayar", {}) };
if (ayar.yon !== 1 && ayar.yon !== -1) ayar.yon = 1; if (!KALDIRACLAR.includes(ayar.kaldirac)) ayar.kaldirac = 10; if (!Array.isArray(ayar.yildiz)) ayar.yildiz = []; if (!KATMANLAR[ayar.katman]) ayar.katman = "bollinger";
let tablo = null, sonuc = okuJson("coinradar.son", null), hata = null, mesgul = false, biten = [0, 50], saatFarki = 0, sonDeneme = 0, tekrar = 0, eskiGorunen = false, secili = null; const ek = new Map();
if (!Array.isArray(sonuc?.coinler) || !sonuc.saat) sonuc = null;
const simdi = () => Date.now() + saatFarki, yonAd = () => (ayar.yon === 1 ? "yükseliş" : "düşüş"), uyum = (c) => (ayar.yon === 1 ? c.yukari : 28 - c.yukari);
const guven = (c) => guvenBul(tablo, ayar.yon, c.yukari), silinme = (c, k = ayar.kaldirac) => silinmeBul(tablo, ayar.yon, k, c.atrOrani), ortSilinme = (k = ayar.kaldirac) => tablo.silinmeOrtalama[ayar.yon][k];
const degisimYaz = (x) => `<span class="${x < 0 ? "eks" : "art"}">${yuzde(x, 1, true)}</span>`;
const HATA = { ag: "Binance'e ulaşılamadı. İnternet bağlantısını kontrol et, bir dakika içinde kendiliğinden yeniden denenir.", engel: "Binance bu ağdan erişime izin vermiyor. Wi-Fi ile mobil veri arasında geçiş yapmak işe yarayabilir.", sinir: "Binance çok sık istek geldiğini söylüyor. Bir dakika içinde kendiliğinden yeniden denenir.", istek: "Binance beklenmeyen bir yanıt verdi. Bir dakika içinde yeniden denenir.", ic: "Hesaplama sırasında bir sorun çıktı. Sayfayı kapatıp yeniden aç." };

// 28 çizgilik iz: çizgi orta hattın üstündeyse o gösterge yükseliş, altındaysa düşüş diyor.
function iz(oylar) {
  let x = 0, g = null, y = ""; oylar.forEach((o, i) => { if (g !== null && OYLAR[i].grup !== g) x += 3.2; g = OYLAR[i].grup; y += `<rect class="${o ? "y" : "a"}" x="${x.toFixed(1)}" y="${o ? 1 : 16}" width="2.8" height="13"/>`; x += 4.2; });
  return `<svg class="iz" viewBox="0 0 ${(x - 1.4).toFixed(1)} 30" preserveAspectRatio="none" aria-hidden="true"><rect class="orta" x="0" y="14.5" width="100%" height="1"/>${y}</svg>`;
}
const riskCubuk = (p) => `<svg class="riskcubuk" aria-hidden="true"><rect class="z" width="100%" height="5" rx="2.5"/><rect class="d" width="${Math.max(2, Math.min(100, p * 100)).toFixed(1)}%" height="5" rx="2.5"/></svg>`;
const dugmeler = (ad, tur, secenek, deger, sinif = "") => `<div class="parca ${sinif}" role="group" aria-label="${ad}">${secenek.map(([v, t]) => `<button data-is="${tur}" data-deger="${v}" aria-pressed="${v === deger}">${t}</button>`).join("")}</div>`;
const secimler = () => `<div class="secim">${dugmeler("Yön", "yon", [[1, "Yükseliş"], [-1, "Düşüş"]], ayar.yon, "dar")}${dugmeler("Kaldıraç", "kaldirac", KALDIRACLAR.map((k) => [k, k + "x"]), ayar.kaldirac)}</div>`;
function durumlar() {
  let y = ""; const z = sonuc && tazelik(sonuc.saat, simdi());
  if (hata) y += `<p class="uyari" role="alert">${HATA[hata] ?? HATA.ag}${sonuc ? ` Ekrandakiler ${z.metin} hesabı.` : ""}</p>`; else if (z?.eski) y += `<p class="uyari" role="status">Bu sayılar eski: ${z.metin} hesabı. ${mesgul ? "Yenisi hazırlanıyor." : "Yenilemek için yukarıdaki düğmeye bas."}</p>`;
  if (!karne.ozet(1, 10).yazildi) y += `<p class="uyari">Telefonda yer kalmadığı için karne kaydedilemiyor.</p>`; return y;
}
const ilerle = () => (mesgul ? `<svg class="ilerle" role="img" aria-label="${biten[1]} coinin ${biten[0]} tanesi hesaplandı"><rect class="iz-zemin" width="100%" height="4" rx="2"/><rect class="dolu" width="${Math.max(2, (biten[0] / biten[1]) * 100).toFixed(0)}%" height="4" rx="2"/></svg>` : "");

function sirali() {
  const v = { uyum: (c) => uyum(c), guven: (c) => guven(c)?.oran ?? -1, silinme: (c) => silinme(c)?.oran ?? c.atrOrani, coin: null }[ayar.sira], yil = new Set(ayar.yildiz), d = { tamam: 0, kisa: 1, hata: 2 };
  return [...sonuc.coinler].map((c, i) => [c, i]).sort(([a, i], [b, j]) => yil.has(b.sembol) - yil.has(a.sembol) || d[a.durum] - d[b.durum] || (a.durum === "tamam" ? (v ? v(b) - v(a) : a.ad.localeCompare(b.ad, "tr")) : 0) || i - j).map(([c]) => c);
}
function satir(c) {
  const yil = ayar.yildiz.includes(c.sembol) ? "★ " : "", ad = guvenli(c.ad), bas = `<span class="coin"><b>${yil}${ad}</b>${Number.isFinite(c.fiyat) ? `<span class="ikincil">${fiyat(c.fiyat)}</span>${Number.isFinite(c.degisim) ? degisimYaz(c.degisim) : ""}` : ""}</span>`;
  if (c.durum !== "tamam") return `<li><div class="satir izgara">${bas}<span class="ikincil kucuk">${c.durum === "kisa" ? "Geçmişi kısa, hesaplanamıyor" : "Verisi gelmedi"}</span></div></li>`;
  const g = guven(c), s = silinme(c), et = `${ad}, güven ${g ? yuzde(g.oran) : "ölçülmedi"}, 28 göstergenin ${uyum(c)} tanesi ${yonAd()} diyor, ${ayar.kaldirac}x silinme riski ${s ? yuzde(s.oran) : "ortalama " + yuzde(ortSilinme())}`;
  return `<li><a class="satir izgara" href="#/coin/${encodeURIComponent(c.sembol)}" aria-label="${et}">${bas}<span>${iz(c.oylar)}<span class="iz-yazi rakam">${uyum(c)}/28</span></span><span class="sag buyuk rakam">${g ? yuzde(g.oran) : "–"}</span><span class="sag">${s ? `<span class="buyuk rakam">${yuzde(s.oran)}</span>${riskCubuk(s.oran)}` : `<span class="ortalama">ort. ${yuzde(ortSilinme())}</span>`}</span></a></li>`;
}
function liste() {
  const z = sonuc && tazelik(sonuc.saat, simdi()), p = sonuc?.piyasa, b = (k, t, sag = "") => `<button class="${sag}" data-is="sira" data-deger="${k}" aria-pressed="${ayar.sira === k}">${t}</button>`;
  return `<header class="ust"><div class="ust-satir"><h1>Coin Radar</h1><button class="yenile" data-is="yenile"${mesgul ? " disabled" : ""}>${mesgul ? `${biten[0]} / ${biten[1]} coin` : "Yenile"}</button></div>
    <p class="ikincil kucuk">${z ? `Son hesap ${z.metin}. Kaynak Binance vadeli.` : "İlk hesap yapılıyor."}</p>${ilerle()}${secimler()}</header>${durumlar()}
    ${sonuc ? `<section class="liste" aria-label="Coinler"><div class="izgara basliklar">${b("coin", "Coin")}${b("uyum", "Uyum")}${b("guven", "Güven", "sag")}${b("silinme", "Silinme", "sag")}</div><ul>${sirali().map(satir).join("")}</ul></section>
    <div class="not"><p>Güven bütün coinlerde %50'ye yakın, çünkü göstergeler geçmişte yönü yazı turadan iyi bilememiş. <a href="#/nasil">Sayılar nasıl okunur</a></p>${silinmeNotu()}
    ${p?.toplam ? `<p>${p.btcDegisim === null ? "" : `BTC son 24 saatte ${yuzde(p.btcDegisim, 1, true)}, 200 saatlik ortalamasının ${p.btcYukarida ? "üstünde" : "altında"}. `}50 saatlik ortalamasının üstündeki coin sayısı: ${p.ustunde} / ${p.toplam}.</p>` : ""}</div>` : hata ? "" : `<p class="bos">50 coin hesaplanıyor. İlk açılışta yaklaşık 10 saniye sürer.</p>`}`;
}
const silinmeNotu = () => (tablo.silinme[ayar.yon][ayar.kaldirac] ? "" : `<p>${ayar.kaldirac}x ${yonAd()} için coin bazında tahmin sınamayı geçemedi. Yazan sayı bütün coinlerin ölçülmüş ortalaması.</p>`);

function coinSayfasi(sembol) {
  const c = sonuc?.coinler.find((x) => x.sembol === sembol), geri = `<a class="geri" href="#/" data-is="geri"><svg viewBox="0 0 11 18" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg>Liste</a>`;
  if (!c) return `<header class="ust">${geri}</header>${durumlar()}<p class="bos">${sonuc ? "Bu coin şu an ilk 50 içinde değil." : "Hesaplanıyor."}</p>`;
  const y = ayar.yildiz.includes(sembol), ust = `<header class="ust"><div class="ust-satir">${geri}<button class="yildiz" data-is="yildiz" data-deger="${guvenli(sembol)}" aria-pressed="${y}" aria-label="${y ? "Üste sabitlemeyi kaldır" : "Listenin üstüne sabitle"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z"/></svg></button></div>
    <div class="ust-satir"><h1>${guvenli(c.ad)}</h1><p><span class="rakam buyuk">${fiyat(c.fiyat)}</span></p></div><div class="ust-satir kucuk ikincil"><span>${tazelik(sonuc.saat, simdi()).metin} kapanışı, dolar</span><span>24 saatte ${Number.isFinite(c.degisim) ? degisimYaz(c.degisim) : "–"}</span></div>${secimler()}</header>${durumlar()}`;
  if (c.durum !== "tamam") return ust + `<p class="bos">${c.durum === "kisa" ? "Bu coin yeni listelenmiş. Göstergeler en az 250 saatlik geçmiş ister, o yüzden sayı yazılmıyor." : "Bu coinin verisi son denemede gelmedi."}</p>`;
  const g = guven(c), s = silinme(c), sr = c.seri, gunluk = sr ? sr.sg.atrp[sr.jg] : null;
  return ust + `<section class="bolum"><dl class="uclu">
    <div><dt class="sol"><span class="deger rakam">${g ? yuzde(g.oran) : "–"}</span></dt><dd><b>Güven</b></dd><dd class="aciklama">${g ? `Göstergeler geçmişte böyleyken ${yonAd()} yönüne girilen işlemlerin kârla bitme oranı. İşlem başına ortalama ${yuzde(g.ortalama, 2, true)}, ${tam(g.ornek)} saatlik örnek.` : "Bu durum ölçülmedi."}</dd></div>
    <div><dt class="sol"><span class="deger rakam">${uyum(c)}/28</span></dt><dd><b>Uyum</b></dd><dd class="aciklama">${iz(c.oylar)}28 göstergeden ${uyum(c)} tanesi ${yonAd()} diyor. Çizgi yukarıysa yükseliş, aşağıysa düşüş.</dd></div>
    <div><dt class="sol"><span class="deger rakam">${s ? yuzde(s.oran) : yuzde(ortSilinme())}</span></dt><dd><b>Silinme riski, ${ayar.kaldirac}x</b></dd><dd class="aciklama">${s ? `${riskCubuk(s.oran)}Bu kadar oynak coinlerde ${ayar.kaldirac}x ${yonAd()} pozisyonunun 24 saat içinde silinme oranı.` : `Bütün coinlerin ortalaması. ${ayar.kaldirac}x ${yonAd()} için coin bazında tahmin sınamayı geçemedi.`}</dd></div></dl></section>
  <section class="bolum"><h2>Kaldıraçta ne olur</h2><table class="tablo"><thead><tr><th scope="col">Kaldıraç</th><th scope="col">Yaklaşık silinme fiyatı</th><th scope="col">Uzaklık</th><th scope="col">24 saatte silinme</th></tr></thead><tbody>${KALDIRACLAR.map((k) => { const p = silinme(c, k); return `<tr${k === ayar.kaldirac ? ' class="secili"' : ""}><td class="rakam">${k}x</td><td class="rakam">${fiyat(c.fiyat * (1 - ayar.yon * uzaklik(k)))}</td><td class="rakam">${yuzde(-ayar.yon * uzaklik(k), 1, true)}</td><td class="rakam">${p ? (p.oran < 0.005 ? "%1'den az" : yuzde(p.oran)) : `ort. ${yuzde(ortSilinme(k))}`}</td></tr>`; }).join("")}</tbody></table>
    <p class="kucuk ikincil not-ust">${gunluk ? `Bu coin bir günde ortalama ${yuzde(gunluk, 1)} oynuyor; ${ayar.kaldirac}x'te silinme uzaklığı bunun ${ondalik(uzaklik(ayar.kaldirac) / gunluk, 1)} katı. ` : ""}Gerçek silinme fiyatı Binance'teki teminat ayarına göre değişir.</p></section>
  ${sr ? `<section class="bolum"><h2>Son 3 gün, saatlik</h2>${dugmeler("Grafik üstünde göster", "katman", Object.entries(KATMANLAR).map(([k, v]) => [k, v[0]]), ayar.katman)}<p class="okuma" id="okuma" aria-live="off"></p><div class="grafik-kutu"><canvas id="grafik" role="img" aria-label="${guvenli(c.ad)} saatlik mum grafiği, hacim, MACD ve RSI. Aynı bilgiler aşağıda yazıyla da var."></canvas></div>
    <div class="anahtar">${KATMANLAR[ayar.katman][1].map(([t, n]) => `<span><svg aria-hidden="true"><rect class="k${n}" width="18" height="4" y="2" rx="2"/></svg>${t}</span>`).join("")}<span>MACD bölümünde <svg aria-hidden="true"><rect class="k1" width="18" height="4" y="2" rx="2"/></svg>MACD, <svg aria-hidden="true"><rect class="k2" width="18" height="4" y="2" rx="2"/></svg>sinyal.</span><span>İçi boş mum: yükselen saat. Dolu mum: düşen saat.</span></div></section>
  <section class="bolum"><h2>Göstergeler ne diyor</h2>${yorumla(c).map((gr) => `<div class="grup"><h3>${gr.ad}</h3><span class="kucuk ikincil">${gr.satirlar.filter((x) => x.yukari).length} / ${gr.satirlar.length} yükseliş</span></div>${gr.satirlar.map((x) => `<div class="gosterge"><b>${x.ad}</b>${x.yukari === null ? "" : `<span class="yon ${x.yukari ? "art" : "eks"}">${x.yukari ? "▲ yükseliş" : "▼ düşüş"}</span>`}<p>${x.cumle}</p></div>`).join("")}`).join("")}
    <div class="grup"><h3>Yön bildirmeyenler</h3></div>${yonsuz(c, sonuc.piyasa, ek.get(sembol)).map((x) => `<div class="gosterge"><b>${x.ad}</b><p>${x.cumle}</p></div>`).join("")}</section>` : `<p class="bos">Grafik ve yorumlar yeni hesap bitince gelir.</p>`}`;
}
function karneSayfasi() {
  const o = karne.ozet(ayar.yon, ayar.kaldirac), g = (t) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(t);
  return `<header class="ust"><h1>Karne</h1><p class="ikincil kucuk">Uygulamanın söyledikleri ile sonradan olanlar.</p>${secimler()}</header><section class="bolum yazi"><p>${o.bas ? `Kayıt ${g(o.bas)} günü başladı.</p><p>Sonuçlanan tahmin: ${tam(o.kapanan)}<br>24 saati dolmamış tahmin: ${tam(o.bekleyen)}${o.kayip ? `<br>Verisi bulunamadığı için sayılmayan: ${tam(o.kayip)}` : ""}` : "Kayıt ilk hesapla birlikte başlar."}</p></section>
    ${o.kapanan ? `<section class="bolum"><h2>Güven tuttu mu, ${yonAd()}</h2><table class="tablo"><thead><tr><th scope="col">Söylenen</th><th scope="col">Durum</th><th scope="col">Kârla biten</th><th scope="col">Ortalama</th></tr></thead><tbody>${o.guven.map((r) => `<tr><td class="rakam">${yuzde(r.oran / 100)}</td><td class="rakam">${tam(r.n)}</td><td class="rakam">${tam(r.kazanan)} (${yuzde(r.kazanan / r.n)})</td><td class="rakam">${yuzde(r.ortalama, 2, true)}</td></tr>`).join("")}</tbody></table></section>
    <section class="bolum"><h2>Silinme riski tuttu mu, ${ayar.kaldirac}x ${yonAd()}</h2>${o.silinme.length ? `<table class="tablo"><thead><tr><th scope="col">Söylenen</th><th scope="col">Durum</th><th scope="col">Beklenen</th><th scope="col">Silinen</th></tr></thead><tbody>${o.silinme.map((r) => `<tr><td class="rakam">%${r.alt} - %${r.ust}</td><td class="rakam">${tam(r.n)}</td><td class="rakam">${yuzde(r.soylenen, 1)}</td><td class="rakam">${yuzde(r.silinen / r.n, 1)}</td></tr>`).join("")}</tbody></table>` : `<p class="ikincil">Bu seçim için coin bazında yüzde yazılmadığından karnesi de yok.</p>`}</section><p class="not">Uygulamanın açık olduğu saatler kaydedilir. Aynı günün saatleri birbirine benzer, bu yüzden birkaç günlük karneye bakıp sonuç çıkarmamak gerekir.</p>` : `<p class="bos">İlk sonuçlar, ilk hesaptan 24 saat sonra uygulama açıldığında yazılır.</p>`}`;
}
function nasilSayfasi() {
  const g = tablo.guven, hep = [...g[1], ...g[-1]].map((r) => r.oran), t = (s) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(s)), o = tablo.silinmeOrtalama[1][10];
  return `<header class="ust"><h1>Nasıl okunur</h1></header>
  <section class="bolum yazi"><h2>Güven</h2><p>Göstergeler geçmişte aynı durumdayken girilen işlemlerin yüzde kaçının kârla bittiğini yazar. Ölçümde bu sayı hep ${yuzde(Math.min(...hep))} ile ${yuzde(Math.max(...hep))} arasında kaldı. Yani göstergeler, hepsi birlikte bakınca bile yönü yazı turadan belirgin biçimde iyi bilemedi.</p><p>Kârla biten sayılması için: bir sonraki saatin başında girildi, hedef ve zarar kes eşit uzaklığa kondu, en geç 24 saatte çıkıldı ve %0,1 masraf düşüldü. Fonlama ücreti hesapta yok.</p></section>
  <section class="bolum yazi"><h2>Uyum</h2>${iz(OYLAR.map((x, i) => (i % 5 === 3 ? 0 : 1)))}<p>28 göstergeden kaçının seçilen yönü gösterdiğidir. Yüksek uyum yüksek kazanma ihtimali demek değildir. Göstergelerin çoğu aynı fiyattan hesaplandığı için genelde birlikte dönerler.</p><p>Çizgiler soldan sağa: trend, hız, hacim, 4 saatlik, günlük. Yukarı çizgi yükseliş, aşağı çizgi düşüş.</p></section>
  <section class="bolum yazi"><h2>Silinme</h2><p>Seçilen kaldıraçla girilen pozisyonun 24 saat içinde silinme ihtimalidir. Coinin şu anki oynaklığına bakar. Örneğin 10x yükseliş pozisyonlarının ortalama ${yuzde(o)} kadarı 24 saatte silinmiş.</p><p>Bu sayı sınandı: tablo eski veriyle kuruldu, sonraki ayların verisinde tutup tutmadığına bakıldı. Tutmayan yerde coin bazında yüzde yazılmaz, "ort." işaretiyle genel ortalama gösterilir.</p></section>
  <section class="bolum yazi"><h2>Neye dayanıyor</h2><p>${tablo.coin} coinin ${t(tablo.veriBas)} ile ${t(tablo.veriSon)} arasındaki saatlik Binance vadeli verisi. Ölçüm günü: ${t(tablo.olcum)}. Geçmişte olan, gelecekte olacağın garantisi değildir.</p><p>Uygulama işlem açmaz, Binance hesabına bağlanmaz ve ne yapılacağını söylemez. Yatırım tavsiyesi değildir.</p></section>`;
}

let sonYol = null;
function goster() {
  if (!tablo) return; eskiGorunen = eskiMi(); const yol = decodeURIComponent(location.hash.slice(2) || ""), coin = yol.startsWith("coin/") ? yol.slice(5) : null, sekme = coin ? "liste" : yol === "karne" ? "karne" : yol === "nasil" ? "nasil" : "liste";
  const odak = document.activeElement?.dataset?.is ? [document.activeElement.dataset.is, document.activeElement.dataset.deger] : null, y = yol === sonYol ? scrollY : yol === "" ? listeYeri : 0; if (yol !== sonYol) secili = null;
  sayfa.innerHTML = coin ? coinSayfasi(coin) : sekme === "karne" ? karneSayfasi() : sekme === "nasil" ? nasilSayfasi() : liste();
  document.querySelectorAll(".sekmeler a").forEach((a) => (a.dataset.sekme === sekme ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (yol !== sonYol && sonYol !== null) sayfa.focus({ preventScroll: true }); else if (odak) [...sayfa.querySelectorAll(`[data-is="${odak[0]}"]`)].find((b) => b.dataset.deger === odak[1])?.focus({ preventScroll: true });
  sonYol = yol; scrollTo(0, y); grafik(); if (coin) ekBilgi(coin);
}
let listeYeri = 0; addEventListener("scroll", () => { if (sonYol === "") listeYeri = scrollY; }, { passive: true });
const seriAl = () => sonuc?.coinler.find((c) => "coin/" + c.sembol === sonYol)?.seri;
function grafik() {
  const k = document.getElementById("grafik"), s = seriAl(); if (!k || !s) return; ciz(k, s, ayar.katman, secili, fiyat); const i = secili ?? s.i, m = s.m;
  document.getElementById("okuma").textContent = `${tazelik(m.t[i], 0).metin} mumu: açılış ${fiyat(m.o[i])}, en yüksek ${fiyat(m.h[i])}, en düşük ${fiyat(m.l[i])}, kapanış ${fiyat(m.c[i])}. RSI ${ondalik(s.s1.rsi[i], 0)}.`;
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
  if (is === "yildiz") ayar.yildiz = ayar.yildiz.includes(deger) ? ayar.yildiz.filter((x) => x !== deger) : [...ayar.yildiz, deger]; else ayar[is] = is === "yon" || is === "kaldirac" ? Number(deger) : deger;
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
