# Solana Scam Shield 🛡️

Cek token Solana sebelum klaim airdrop — memo risiko Bahasa Indonesia sederhana
untuk airdrop hunter Indonesia. Tempel alamat mint, dapat skor risiko 0–100
dengan setiap angka tertelusur ke sumbernya. Tidak pernah meminta seed phrase,
tidak pernah menandatangani atau mengirim transaksi.

Dibangun untuk **Long Tail Hackathon (Superteam x CoinGecko)**, track
*AI Agents with CoinGecko Data*. Submission deadline: 16 Des 2026, 06.59 WIB.

## Cara jalan

Butuh Node.js 18+ (fetch bawaan). Tanpa dependensi, tanpa API key.

```bash
node scam-shield.js <alamat-mint-solana>

# contoh token relatif aman (BONK):
node scam-shield.js DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263

# atau:
npm run demo
```

## Contoh hasil terverifikasi (13 Des 2026, data asli)

| Token | Skor | Bukti dari output |
|---|---|---|
| Bonk (BONK) | **0/100** relatif rendah | Likuiditas $1.260.670, volume 24j $160.973, market cap $166.989.666, mint & freeze authority `null`, terdaftar di CoinGecko sebagai `bonk` |
| DuoCoin (DUO), token pool baru | **60/100** risiko tinggi | Likuiditas hanya $1.702, volume 24j $5.641 (>3× likuiditas), belum terdaftar di CoinGecko |
| Alamat bukan mint SPL | **90/100** risiko tinggi | Tidak ada di CoinGecko/GeckoTerminal dan bukan akun mint token SPL di Solana mainnet |

Angka berubah mengikuti pasar; jalankan sendiri untuk melihat nilai terbaru.
Screenshot output asli ada di folder `screenshots/`, video demo di
`demo-solana-scam-shield.mp4`.

## How CoinGecko API is used

Data pasar inti berasal dari CoinGecko lewat GeckoTerminal API:

- `api.geckoterminal.com/api/v2/networks/solana/tokens/{address}` —
  harga, market cap, FDV, likuiditas pool (`total_reserve_in_usd`),
  volume 24 jam, dan `coingecko_coin_id`.
- `.../tokens/{address}/pools` — cadangan bila endpoint token belum
  mengisi likuiditas/volume untuk pool yang sangat baru; likuiditas dan
  volume dijumlahkan dari pool terindeks untuk mint tersebut.

Skor risiko dihitung dari likuiditas, rasio volume/likuiditas (indikasi
wash trading/hype), rasio FDV/market cap (risiko dilusi), dan status
pendaftaran coin di CoinGecko. Semua angka ditampilkan apa adanya beserta
waktu pengambilan — tidak ada hasil fabrikasi. Atribusi yang tampil di
setiap output: "Data pasar: CoinGecko / GeckoTerminal".

## How Solana is used

Data onchain dibaca langsung dari Solana mainnet RPC
(`getAccountInfo`, encoding `jsonParsed`, read-only):

- `mintAuthority` — apakah pembuat masih bisa mencetak token baru.
- `freezeAuthority` — apakah wallet pemegang bisa dibekukan.
- Validasi bahwa alamat benar-benar akun mint token SPL.

Dua sinyal authority ini tidak tersedia dari data pasar saja dan sering
jadi tanda rug pull. RPC dicoba berurutan: `SOLANA_RPC_URL` dari
environment bila diisi, lalu endpoint publik mainnet-beta, lalu
publicnode — masing-masing dengan timeout dan satu kali retry, karena
RPC publik sering rate-limit. Tidak ada transaksi, tidak ada tanda
tangan, tidak ada seed phrase.

## Skor risiko

| Sinyal | Poin |
|---|---|
| Likuiditas < $10rb / < $100rb | +35 / +20 |
| Data likuiditas tidak tersedia | +20 |
| Volume 24j > 3× likuiditas | +15 |
| Data volume tidak tersedia | +10 |
| FDV > 5× market cap | +10 |
| Mint authority masih hidup | +25 |
| Freeze authority masih hidup | +15 |
| Belum terdaftar di CoinGecko | +10 |
| Data mint tidak terbaca via RPC | +20 |
| Bukan akun mint SPL / tidak ada pool terindeks | +40 / +50 |

≥60 risiko tinggi · 30–59 hati-hati · <30 relatif rendah (tetap verifikasi link resmi).

## Setup

Tidak wajib. Bila ingin RPC sendiri, salin `.env.example` ke `.env`,
isi `SOLANA_RPC_URL`, lalu jalankan dengan
`node --env-file=.env scam-shield.js <mint>` (Node 20+).
Jangan pernah commit API key/rahasia asli; `.env` sudah masuk `.gitignore`.

## Batasan jujur

- Skor adalah sinyal awal, bukan jaminan aman/scam. Token tiruan bisa
  memakai nama yang sama — selalu cocokkan mint dengan pengumuman resmi.
- Konsentrasi holder belum dinilai: `getTokenLargestAccounts` di RPC
  publik kena rate-limit (429) saat pengujian, jadi sinyal itu sengaja
  tidak dikarang.
- Data pool token sangat baru bisa berubah dalam hitungan menit.

## Status sebelum submit

- [x] CLI jalan end-to-end dengan data asli (BONK 0/100, token berisiko 60/100, alamat bukan mint 90/100)
- [x] Jalur Solana RPC mint/freeze authority terverifikasi jalan (13 Des 2026)
- [x] Screenshot output asli 3 buah di `screenshots/`
- [x] Video demo ≤3 menit (`demo-solana-scam-shield.mp4`)
- [ ] Repo GitHub publik (upload zip oleh Kenny)
- [ ] Upload video demo ke link publik
- [ ] Submit di listing Superteam sebelum 16 Des 06.59 WIB
