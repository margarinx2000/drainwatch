# Teks submit DrainWatch, siap salin dari HP

Target submit 15 Dec 2026 siang WIB. Tenggat 16 Dec 2026 06.59 WIB.
Track: Trading and Financial Markets. Satu track saja.

Sebelum submit, satu hal belum beres: video demo versi terbaru 2 menit
25 detik di video/drainwatch-demo-v3.mp4 sudah jadi, tapi belum diunggah publik. Link video di bawah
jangan diisi sebelum video benar-benar publik dan bisa dibuka tanpa
login. Angka ronde dan alert di deskripsi samakan lagi pada hari submit,
karena data naik tiap 10 menit.

Langkah dari HP:
1. Buka superteam.fun, masuk akunmu, buka hackathon Long Tail.
2. Pilih track Trading and Financial Markets.
3. Tekan Submit, isi kolom satu per satu dari teks di bawah ini.
4. Unggah sampul docs/cover.png bila formulir minta gambar.
5. Periksa semua link bisa dibuka, lalu kirim.
6. Kirim tangkapan layar bukti terkirim ke Syepi.

---

Project name:
DrainWatch

One line:
Liquidity leaves first. DrainWatch catches it.

Description:
DrainWatch watches 150 Solana DEX pools every 10 minutes and alerts holders and LPs when reserves drain fast, with the exit value they would have lost. When a pool's reserves leave fast, the price chart is the last place it shows, so we snapshot the reserves themselves using the CoinGecko onchain API, measure drain velocity over 30m, 1h and 6h, and check whether the money side is leaving faster than the token side. Every alert shows what a holder position worth $1,000 at the baseline was worth at the alert, plus the slippage cost of exiting. Live since 5 Dec 2026 with 233 published snapshot rounds and 135 alerts in the ledger as of 11 Dec, including AU79/SOL reserves down 99.5% in 30 minutes and VIDA/SOL down 82.5% in one hour, caught live. Every figure recomputes from the published JSON with one command, node scripts/verify-proof.mjs. A drain is not a verdict, liquidity can leave for honest reasons, and the exit shrinks either way. That shrinking exit is what we measure, and the Drain Clock turns it into a countdown: enter your position size on any pool page and it shows how long you have, at the current drain rate, before exiting costs over 5% in slippage. Data by CoinGecko API.

Live app:
https://margarinx2000.github.io/drainwatch/site/

GitHub repo:
https://github.com/margarinx2000/drainwatch

Demo video:
BELUM DIUNGGAH, isi setelah video publik

Role of the CoinGecko API:
CoinGecko is the product's only data source. The onchain megafilter endpoint selects the 150-pool Solana watch universe, multi-pool snapshots every 10 minutes are the product's memory, and pool OHLCV gives price context. Drain velocity, one-sidedness and exit values are all computed from our own CoinGecko snapshot history and are reproducible from the published JSON.

How the project uses Solana:
Every data point is a Solana onchain DEX pool, Raydium, Orca, Meteora, pump.fun and more, served by CoinGecko's onchain endpoints for network solana. Pool and token addresses throughout are Solana addresses, and each alert links to the Solana pool it fired on.

Team X:
@satuemrc
