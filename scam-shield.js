#!/usr/bin/env node
// Solana Scam Shield — memo risiko Bahasa Indonesia sederhana untuk airdrop hunter.
// Market data: CoinGecko via GeckoTerminal public API (no key needed for demo).
// Onchain data: Solana mainnet RPC getAccountInfo (read-only, no seed phrase ever).
const addr = process.argv[2];
if (!addr || addr === '--help' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr)) {
  console.error('Usage: node scam-shield.js <solana-mint-address>');
  console.error('Contoh (BONK): node scam-shield.js DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
  process.exit(addr === '--help' ? 0 : 1);
}
const fmt = (n, d = 0) => n == null || isNaN(n) ? 'tidak tersedia' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: d });

async function fetchJson(url, opts = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...opts, signal: ctrl.signal });
    return await r.json();
  } finally { clearTimeout(t); }
}

// Try the user's RPC first (if set), then public endpoints. Public RPCs
// rate-limit, so fall through instead of failing the whole check.
const RPC_ENDPOINTS = [
  ...(process.env.SOLANA_RPC_URL ? [process.env.SOLANA_RPC_URL] : []),
  'https://api.mainnet-beta.solana.com',
  'https://solana-rpc.publicnode.com',
];
async function rpcMintInfo() {
  for (const ep of RPC_ENDPOINTS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const j = await fetchJson(ep, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [addr, { encoding: 'jsonParsed' }] })
        });
        const info = j?.result?.value?.data?.parsed?.info;
        if (info && 'mintAuthority' in info) return info;
        if (j?.result && j.result.value === null) return null; // account truly absent
        if (j?.result?.value) return { notMint: true }; // account exists, not an SPL mint
      } catch { /* timeout/network: try next */ }
    }
  }
  return undefined; // could not read
}

function authorityNotes(mint, notes) {
  let score = 0;
  if (mint === undefined) { notes.push('🔴 Data mint Solana tidak terbaca via RPC — verifikasi manual di explorer.'); return 20; }
  if (mint === null || mint.notMint) { notes.push('🔴 Alamat ini bukan akun mint token SPL di Solana mainnet.'); return 40; }
  if (mint.mintAuthority) { score += 25; notes.push(`🔴 Mint authority MASIH HIDUP (${mint.mintAuthority}) — pembuat bisa cetak token baru.`); }
  else notes.push('🟢 Mint authority sudah dimatikan (null) — supply tidak bisa ditambah pembuat.');
  if (mint.freezeAuthority) { score += 15; notes.push(`🟡 Freeze authority masih hidup (${mint.freezeAuthority}) — wallet pemegang bisa dibekukan.`); }
  else notes.push('🟢 Freeze authority sudah dimatikan (null).');
  return score;
}

async function main() {
  const [gt, mint] = await Promise.all([
    fetchJson(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${addr}`).catch(() => null),
    rpcMintInfo(),
  ]);
  const a = gt?.data?.attributes;
  const now = new Date().toISOString();

  if (!a) {
    // No indexed pool on CoinGecko/GeckoTerminal: still report onchain facts.
    const notes = ['🔴 Token tidak ditemukan di data CoinGecko/GeckoTerminal — sangat baru / tanpa pool terindeks.'];
    const score = Math.min(100, 50 + authorityNotes(mint, notes));
    console.log('🛡️ Solana Scam Shield: token tidak terdaftar');
    console.log(`Mint: ${addr}`);
    console.log(`Skor risiko: ${score}/100 — RISIKO TINGGI — jangan klaim/connect wallet dulu`);
    notes.forEach(n => console.log('- ' + n));
    console.log('Memo: token airdrop resmi biasanya punya pool terindeks dan pengumuman mint yang bisa dicocokkan. Tanpa itu, anggap mencurigakan.');
    console.log(`Data pasar: CoinGecko / GeckoTerminal · Data onchain: Solana mainnet RPC (read-only) · ${now}`);
    return;
  }

  let liq = parseFloat(a.total_reserve_in_usd), vol = parseFloat(a.volume_usd?.h24);
  if (!liq || isNaN(liq)) {
    // Token endpoint sometimes omits reserve for brand-new pools; sum the
    // indexed pools for this mint from the same CoinGecko/GeckoTerminal API.
    const pools = await fetchJson(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${addr}/pools`).catch(() => null);
    const rows = pools?.data || [];
    if (rows.length) {
      liq = rows.reduce((sum, p) => sum + (parseFloat(p.attributes.reserve_in_usd) || 0), 0);
      if (!vol || isNaN(vol)) vol = rows.reduce((sum, p) => sum + (parseFloat(p.attributes.volume_usd?.h24) || 0), 0);
    }
  }
  const fdv = parseFloat(a.fdv_usd), mcap = parseFloat(a.market_cap_usd);
  let score = 0; const notes = [];
  if (!liq || isNaN(liq)) { score += 20; notes.push('🟡 Data likuiditas tidak tersedia dari CoinGecko/GeckoTerminal — anggap belum terbukti aman.'); }
  else if (liq < 10000) { score += 35; notes.push(`🔴 Likuiditas hanya $${fmt(liq)} — sangat tipis, harga gampang dimanipulasi.`); }
  else if (liq < 100000) { score += 20; notes.push(`🟡 Likuiditas $${fmt(liq)} — masih tipis.`); }
  else notes.push(`🟢 Likuiditas $${fmt(liq)} — relatif dalam.`);
  if (vol && liq && vol / liq > 3) { score += 15; notes.push(`🟡 Volume 24j $${fmt(vol)} jauh di atas likuiditas — indikasi wash trading/hype.`); }
  else if (!vol || isNaN(vol)) { score += 10; notes.push('🟡 Data volume 24 jam tidak tersedia.'); }
  else notes.push(`🟢 Volume 24 jam $${fmt(vol)}.`);
  if (fdv && mcap && fdv / mcap > 5) { score += 10; notes.push(`🟡 FDV $${fmt(fdv)} >> market cap $${fmt(mcap)} — risiko dilusi supply.`); }
  score += authorityNotes(mint, notes);
  if (!a.coingecko_coin_id) { score += 10; notes.push('🟡 Belum terdaftar sebagai coin di CoinGecko.'); }
  else notes.push(`🟢 Terdaftar di CoinGecko sebagai "${a.coingecko_coin_id}".`);
  score = Math.min(100, score);
  const label = score >= 60 ? 'RISIKO TINGGI — jangan klaim/connect wallet dulu'
    : score >= 30 ? 'HATI-HATI — cek ulang sumber link klaim' : 'RISIKO RELATIF RENDAH — tetap verifikasi link resmi';
  console.log(`🛡️ Solana Scam Shield: ${a.name} (${a.symbol})`);
  console.log(`Mint: ${addr}`);
  console.log(`Skor risiko: ${score}/100 — ${label}`);
  console.log(`Harga $${fmt(a.price_usd, 8)} · Market cap $${fmt(mcap)} · FDV $${fmt(fdv)}`);
  notes.forEach(n => console.log('- ' + n));
  console.log('Memo: cocokkan alamat mint ini dengan pengumuman resmi proyek sebelum klaim. Token tiruan sering memakai nama yang sama.');
  console.log(`Data pasar: CoinGecko / GeckoTerminal · Data onchain: Solana mainnet RPC (read-only) · ${now}`);
}
main().catch(e => { console.error('Gagal:', e.message); process.exit(1); });
