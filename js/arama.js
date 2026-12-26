// Arama kutusu: kısa adla (BTC) ya da bilinen uzun adla (Bitcoin) bulur. Büyük küçük harf, Türkçe harf, boşluk ve "/USDT" fark etmez.
const ADLAR = {
  BTC: "Bitcoin", ETH: "Ethereum", BNB: "Binance Coin", XRP: "Ripple", SOL: "Solana", DOGE: "Dogecoin", ADA: "Cardano", TRX: "Tron", AVAX: "Avalanche", LINK: "Chainlink", DOT: "Polkadot", LTC: "Litecoin", BCH: "Bitcoin Cash", XLM: "Stellar", XMR: "Monero",
  ZEC: "Zcash", ETC: "Ethereum Classic", HBAR: "Hedera", UNI: "Uniswap", NEAR: "Near Protocol", APT: "Aptos", ICP: "Internet Computer", FIL: "Filecoin", ATOM: "Cosmos", ARB: "Arbitrum", OP: "Optimism", INJ: "Injective", ALGO: "Algorand", VET: "VeChain",
  TON: "Toncoin", SHIB: "Shiba Inu", PENGU: "Pudgy Penguins", WIF: "dogwifhat", HYPE: "Hyperliquid", TAO: "Bittensor", ENA: "Ethena", WLD: "Worldcoin", WLFI: "World Liberty Financial", TIA: "Celestia", STRK: "Starknet", INIT: "Initia", ME: "Magic Eden",
  MON: "Monad", ZRO: "LayerZero", AERO: "Aerodrome", CRV: "Curve", XPL: "Plasma", EGLD: "MultiversX Elrond", JUP: "Jupiter", EIGEN: "EigenLayer", LDO: "Lido", POL: "Polygon Matic", PAXG: "Pax Gold", XAUT: "Tether Gold", CKB: "Nervos", SAND: "Sandbox",
  STX: "Stacks", CAKE: "PancakeSwap", RVN: "Ravencoin", APE: "ApeCoin", AR: "Arweave", W: "Wormhole", FET: "Fetch.ai", RUNE: "THORChain", KAS: "Kaspa", TRB: "Tellor", RED: "RedStone", BAT: "Basic Attention Token", QNT: "Quant", ZIL: "Zilliqa", CFX: "Conflux",
  VIRTUAL: "Virtuals", COMP: "Compound", GRT: "The Graph", XTZ: "Tezos", S: "Sonic", BERA: "Berachain", ENS: "Ethereum Name Service", MANA: "Decentraland", AXS: "Axie Infinity", CHZ: "Chiliz", SNX: "Synthetix", YFI: "Yearn", KSM: "Kusama", ROSE: "Oasis",
  ENJ: "Enjin", LPT: "Livepeer", IMX: "Immutable", RAY: "Raydium", RAYSOL: "Raydium", KNC: "Kyber", CELO: "Celo", ZEN: "Horizen", ONT: "Ontology", ICX: "Icon", SUSHI: "SushiSwap", LRC: "Loopring", SKL: "Skale", STORJ: "Storj", MASK: "Mask Network",
};
const sade = (s) => s.toLocaleLowerCase("en").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i").replace(/[^\p{L}\p{N}]/gu, "");
export const sorgu = (s) => { const q = sade(s); return q.length > 4 && q.endsWith("usdt") ? q.slice(0, -4) : q; };
// 1000PEPE gibi adlarda baştaki sayı Binance'in birimidir, asıl ad ondan sonra gelir.
const kok = (ad) => ad.replace(/^1(0+|M)(?=\p{L})/u, "");
function puan(ad, q) {
  const k = kok(ad), a = [ad, k].map(sade), uzun = ADLAR[k] ?? "", u = [uzun, ...uzun.split(" ")].map(sade);
  return a.includes(q) || u[0] === q ? 0 : a.some((x) => x.startsWith(q)) ? 1 : u.some((x) => x.startsWith(q)) ? 2 : a.some((x) => x.includes(q)) ? 3 : null;
}
// Tam eşleşen en üste gelir, sonra kısa adı, sonra uzun adı o harflerle başlayanlar. Eşitlikte listenin kendi sırası korunur.
export function ara(coinler, metin) {
  const q = sorgu(metin); if (!q) return coinler;
  return coinler.map((c) => [c, puan(c.ad, q)]).filter(([, p]) => p !== null).sort((a, b) => a[1] - b[1]).map(([c]) => c);
}
