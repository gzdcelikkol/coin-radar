const sayi = (x, b) => x.toLocaleString("tr-TR", { minimumFractionDigits: b, maximumFractionDigits: b });
export function yuzde(x, b = 0, isaretli = false) { // 0.021 -> "%2,1", -0.021 -> "-%2,1"
  if (!Number.isFinite(x)) return "–"; const y = sayi(Math.abs(x * 100), b), sifir = Number(Math.abs(x * 100).toFixed(b)) === 0; return (sifir ? "" : x < 0 ? "-" : isaretli ? "+" : "") + "%" + y;
}
export function fiyat(x) { if (!Number.isFinite(x)) return "–"; const b = x >= 10000 ? 0 : x >= 100 ? 1 : x >= 1 ? 3 : Math.min(10, 3 - Math.floor(Math.log10(x || 1))); return sayi(x, b); }
export const tam = (x) => Math.round(x).toLocaleString("tr-TR");
export const ondalik = (x, b = 1) => (Number.isFinite(x) ? sayi(x, b) : "–");
export function para(x) { const [d, ad] = x >= 1e9 ? [1e9, "milyar"] : x >= 1e6 ? [1e6, "milyon"] : [1, ""]; return `${sayi(x / d, d === 1 ? 0 : 1)} ${ad} dolar`.replace("  ", " "); }
export const kisaPara = (x) => { if (!Number.isFinite(x)) return "–"; const m = Math.round(x / 1e9); return m >= 1000 ? `${sayi(x / 1e12, 2)} trilyon $` : `${m} milyar $`; }; // 805,4 milyar -> "805 milyar $"
// 52 -> "52'si", 48 -> "48'i"
export function kaci(n) { const s = n % 100 === 0 ? (n ? "ü" : "ı") : n % 10 ? ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"][n % 10] : ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"][n / 10]; return `${n}'${s}`; }
export const guvenli = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
