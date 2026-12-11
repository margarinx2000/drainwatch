# Studi pemenang untuk DrainWatch, Long Tail CoinGecko x Superteam

Tanggal riset: 11 Dec 2026 pagi WIB.
Track: Trading and Financial Markets.
Tenggat resmi track: submit sebelum deadline di Superteam Earn. Halaman resmi yang dibuka menyebut build window 1 sampai 15 Dec dan hasil 22 Dec. Jam tutup persis di formulir submit belum saya verifikasi dari formulirnya, jadi angka 16 Dec 2026 06.59 WIB dari brief belum saya kunci sebagai fakta resmi di studi ini.
Live DrainWatch dari brief: https://margarinx2000.github.io/drainwatch/site/
Repo dari brief: github.com/margarinx2000/drainwatch

## Kesimpulan jujur dulu

DrainWatch punya inti yang layak menang di track ini: masalahnya spesifik, datanya benar-benar menggerakkan produk, buktinya bukan mockup, dan ada alert nyata dari data live. Itu modal yang lebih kuat dari sekadar dashboard harga.

Tetapi paket submit saat ini belum standar pemenang. Kelemahan terbesarnya bukan fitur, melainkan kepercayaan angka dan sampul cerita:

1. Screenshot utama README masih keadaan 5 Dec, 4 snapshot, 4 alert. Padahal data lokal yang saya cek 11 Dec sudah 175 ronde dan 120 alert. Bukti terkuat DrainWatch justru tidak terlihat di sampul.
2. Screenshot utama menampilkan Reserves on board sebesar $468,644,214,627. Angka sebesar itu di papan 150 pool long-tail akan dibaca juri sebagai data kotor atau bug, tepat di track yang lensanya adalah angka harus benar.
3. Exit consequence saat ini mudah diserang juri trading. Menjual $1,000 sekarang dibanding menjual $1,000 sejam lalu hampir selalu kembali mendekati $1,000, jadi selisih kecilnya menyembunyikan kerugian holder yang jumlah tokennya tetap. Contoh VIDA/SOL turun cadangan 82,5 persen tetapi selisih exit $1,000 hanya sekitar $3,99. Itu benar sebagai biaya slippage untuk nilai jual yang sama, tetapi salah kesan bila dijual sebagai nilai keluar holder.
4. One-sidedness +459,0 persen tanpa penjelasan visual akan terlihat seperti angka rusak, walaupun mungkin hasil rumus. Juri tidak akan menggali metodologi untuk membela angka yang tampak mustahil.
5. Klaim memantau tiap 10 menit dan around the clock terlalu mutlak dibanding data lokal. Median jarak ronde memang sekitar 10 menit, tetapi ada 26 celah di atas 30 menit dan celah terbesar sekitar 6 jam dari 175 ronde yang saya hitung. Di track ini, kejujuran cakupan lebih bernilai daripada klaim mulus.
6. Belum ada aksi pengguna yang jelas. Trader atau LP yang membuka situs hanya bisa membaca papan. Tidak ada pencarian pool, watchlist, wallet read-only, atau langganan alert yang terlihat dari README dan situs lokal. Pertanyaan juri, apakah seseorang akan memakainya minggu depan, belum terjawab sekuat produknya.

Nilai saya saat ini, sebagai penilaian riset bukan janji hasil: produk 7,5 dari 10, paket presentasi 6 dari 10. Perbaikan di bawah bisa mengangkat presentasi ke kelas pemenang tanpa mengganti konsep.

## Sumber yang benar-benar dibuka

Sumber resmi dan primer yang dibuka teksnya pada riset ini:

1. CoinGecko, Meet The CoinGecko MCP Hackathon 2025 Winners.
   https://www.coingecko.com/learn/mcp-hackathon-winners-2025
2. Superteam Earn, Long Tail Trading and Financial Markets with Coingecko Data.
   https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data/
3. Superteam Earn, Long Tail hackathon page.
   https://superteam.fun/earn/hackathon/long-tail
4. Colosseum, Announcing the Winners of the Solana Cypherpunk Hackathon.
   https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/
5. Repo pesaing publik di track yang sama, RangeLab. Ini bukan pemenang, hanya pembanding standar paket submit yang sudah publik.
   https://github.com/Shadow1086/rangelab
6. File lokal DrainWatch yang dibaca tanpa diubah: README.md, video/SCENES.md, video/NARRATION.md, data/alerts.json, data/index.json, dan screenshot docs/screenshots/drain-board.png.

Yang belum terverifikasi:

1. Daftar pemenang resmi Superteam Earn untuk hackathon trading sejenis sebelum Long Tail belum ketemu dari sumber resmi pada pencarian ini. Saya tidak mengarang nama pemenang Superteam.
2. Halaman Colosseum Frontier gagal dibuka pada percobaan ini, jadi isinya tidak saya pakai sebagai bukti yang sudah dibuka. Hanya hasil pencarian yang terlihat, dan itu tidak cukup.
3. Dimensi sampul atau thumbnail yang diminta formulir Superteam Earn belum terverifikasi. Spesifikasi sampul di bawah adalah rekomendasi desain, bukan syarat resmi.
4. Situs live DrainWatch tidak saya buka lewat browser pada riset ini. Penilaian visual memakai screenshot lokal dan README lokal. Keadaan live persis saat submit tetap wajib dicek ulang.
5. Video demo lokal tidak saya putar penuh. Penilaian video memakai SCENES.md dan NARRATION.md.

## Kriteria resmi Long Tail track Trading

Dari halaman resmi Superteam Earn track Trading:

1. Usefulness: masalah nyata untuk pengguna spesifik. Apakah seseorang akan memakainya minggu depan.
2. Coingecko data at work: data menggerakkan produk dan dipakai dengan baik.
3. Execution: bekerja end to end dan juri bisa menjalankannya dari README.
4. Solana integration: pemakaian Solana yang bermakna, misalnya data onchain, wallet, pembayaran, program, Actions, atau Blinks.
5. Design and demo: UX jelas dan cerita 3 menit yang jelas.

Lensa track, kata resmi halamannya: are the numbers right, and is the risk handled. Artinya, apakah angkanya benar dan apakah risikonya ditangani.

Track ini untuk alat yang membantu trader, LP, dan treasury menemukan, mengukur ukuran, mengeksekusi, dan mengelola posisi di Solana. Risk dashboard secara eksplisit termasuk. Halaman resmi juga bilang angka harus benar, risiko harus terlihat, dan peserta tidak perlu menunjukkan profit.

Syarat submit resmi yang relevan:

1. Link aplikasi live atau demo.
2. Repo GitHub publik.
3. Video demo maksimal 3 menit yang bisa dilihat siapa pun dengan link.
4. README berisi langkah setup, .env.example tanpa kunci asli, bagian How Coingecko API is used, bagian How Solana is used, 2 sampai 4 screenshot atau GIF, dan untuk proyek lama, apa yang dibangun sejak 1 Dec.
5. Atribusi data CoinGecko di tempat data ditampilkan.
6. Bukan slide, mockup, atau video konsep tanpa build yang bekerja.
7. Bukan proyek yang menyebut CoinGecko tetapi tidak memakai API secara bermakna.
8. Bukan template atau recipe Builder Kit yang hanya diganti kulit.
9. Kunci bocor, hasil palsu, atau satu proyek masuk beberapa track membuat entri gugur.
10. Proyek harus memakai Solana. Data onchain Solana memenuhi salah satu jalurnya menurut halaman resmi.
11. Hadiah uang hanya juara 1 sampai 3, yaitu $3,000, $2,000, dan $1,250 USDC, ditambah paket API. Juara 4 dan 5 hanya paket API, bukan uang tunai.

Catatan penting: halaman resmi memberi ide awal seperti backtester DEX tanpa survivorship bias, LP position planner, funding monitor, execution quality report, dan tokenized asset premium tracker. DrainWatch tidak meniru ide itu. Itu bagus untuk orisinalitas, asal risiko dan angkanya dibuktikan.

## Pemenang CoinGecko sebelumnya, pola yang terlihat

CoinGecko MCP Hackathon 2025 berjalan 15 Jul sampai 15 Aug 2025. Kriteria resminya tiga: innovation, usefulness, dan community love. Sepuluh pemenang diumumkan.

Tiga pemenang kategori teratas:

1. Most Innovative: Ask Siri About Crypto. Cerita satu kalimatnya langsung kebayang, tanya Siri dan dapat data crypto live dengan suara.
2. Most Useful: Crypto Trading Simulator. Pengguna spesifiknya pemula, modal virtual $1,000, trading memakai data real time, ada portfolio tracker dan What If calculator.
3. Community Love: GeckoPilot. Analis crypto AI lewat percakapan natural, lalu pengguna bisa bertindak dari analisis itu, membeli token dan melihat holdings dalam satu antarmuka.

Tujuh pemenang lain:

1. Crypto Weather Forecast Extension, pasar sebagai cuaca di browser.
2. Blotchain, aliran likuiditas sebagai jaringan animasi.
3. Crypto Market Prediction, pasar prediksi yang pertanyaannya dibuat dari data live.
4. Cryptomap, negara sebagai ticker token berdasarkan market cap.
5. CoinCub, asisten data pasar di Telegram.
6. CoinGenie, bot yang menjawab pertanyaan crypto saat ditag di X.
7. Crypto Weather, grafik crypto menjadi ramalan cuaca.

Pola nama:

1. Nama terbaik langsung menyebut aksi atau metafora yang bisa diingat dalam sekali baca. Ask Siri About Crypto, Crypto Trading Simulator, GeckoPilot, CoinCub, CoinGenie.
2. Nama yang generik seperti Crypto Market Prediction tetap menang, tetapi ceritanya sangat konkret, ada mock rewards dan pertanyaan otomatis dari data live.
3. Tidak ada nama pemenang yang butuh penjelasan teknis dulu sebelum orang paham manfaatnya.

Pola cerita satu kalimat:

1. Selalu ada pengguna atau situasi yang jelas, pemula, orang yang bertanya ke Siri, orang di Telegram, orang yang menag bot di X.
2. Selalu ada aksi yang bisa didemokan dalam hitungan detik, bertanya, trading simulasi, melihat cuaca pasar, menag bot.
3. Data CoinGecko bukan tempelan. Data live adalah bahan bakar aksi itu.

Pola bukti dan demo:

1. Halaman pemenang CoinGecko tidak menampilkan skor teknis, arsitektur, atau jumlah endpoint. Yang ditonjolkan adalah pengalaman pengguna dan hasil yang terlihat.
2. GeckoPilot menang bukan hanya karena analisis, tetapi karena analisis bisa dilanjutkan menjadi tindakan dalam satu tempat.
3. Crypto Trading Simulator menang usefulness karena risikonya dibuat aman untuk pemula dan ada alat What If. Ini pelajaran langsung untuk DrainWatch, angka risiko harus diterjemahkan menjadi keputusan pengguna.
4. Blotchain menunjukkan visualisasi likuiditas bisa menang bila metaforanya kuat. DrainWatch punya bahan visual yang sama kuatnya, cadangan yang mengering, tetapi sampul saat ini masih tabel padat.

## Pemenang Solana sejenis dari Colosseum Cypherpunk

Colosseum adalah jalur hackathon Solana Foundation, bukan Superteam Earn. Saya pakai sebagai pembanding selera juri Solana, bukan sebagai bukti aturan Superteam.

Di track DeFi Cypherpunk:

1. Juara 1 Yumi Finance, buy now pay later onchain dari underwriting sampai loan origination.
2. Juara 2 Kormos, yield generation dengan fractional reserves primitive.
3. Juara 3 Rekt, aplikasi mobile trading gamified.
4. Juara 4 Archer, trading engine dengan dual flow batch auctions.
5. Juara 5 Hobba, pembayaran dengan self repaying loans.

Pola yang bisa dipinjam:

1. Nama pendek, satu kata atau dua kata, mudah disebut. Yumi, Kormos, Rekt, Archer, Hobba. DrainWatch sudah memenuhi pola ini.
2. Deskripsi pemenang selalu satu frasa benda atau aksi, bukan daftar fitur. DrainWatch harus bisa diringkas sependek itu di sampul dan kalimat pertama submit.
3. Produk keuangan yang menang menjanjikan mekanisme baru atau pengalaman baru, bukan hanya menampilkan data yang sudah ada di tempat lain. DrainWatch harus menekankan mekanismenya, snapshot cadangan sendiri tiap ronde, drain velocity, one sidedness, dan exit consequence, bukan sekadar papan pool.
4. Skala lapangan besar, 1.576 proyek final di Cypherpunk menurut Colosseum. Di lapangan seramai itu, sampul dan kalimat pertama adalah penyaring. Tabel bagus saja tidak cukup.

## Pembanding pesaing publik di track yang sama

RangeLab adalah repo publik untuk track Trading Long Tail yang sama. Belum tentu menang dan belum tentu submit final. Nilainya sebagai pembanding standar paket:

1. Judul repo langsung berisi nama, fungsi, hackathon, dan track.
2. Quick start tanpa install, tanpa kunci, tanpa signup.
3. Ada verify script yang menjalankan jalur penuh terhadap data live dan keluar dengan kode sukses.
4. README punya bagian Assumptions, read before trusting the numbers.
5. README punya bagian Judging criteria, how this maps, yang menjawab lima kriteria resmi satu per satu.
6. Angka contoh konkret disebut di README, termasuk hasil backtest dan perbandingan pool.

DrainWatch kalah di tiga hal paket dibanding pembanding ini:

1. Juri DrainWatch yang mau menjalankan universe selection butuh kunci Analyst. Situs live memang bisa dibuka tanpa kunci, tetapi README harus menaruh jalur tanpa kunci paling depan, buka situs live, lalu dry run offline, baru jalur kunci Analyst.
2. DrainWatch belum punya bagian pemetaan kriteria juri di README yang saya baca.
3. DrainWatch belum menaruh asumsi dan batas angka di depan. Metodologi ada, tetapi sampul README masih menjual klaim besar sebelum memberi batasnya.

DrainWatch menang di satu hal besar dibanding pembanding itu: bukti operasi nyata berhari hari, 175 ronde dan 120 alert pada cek lokal 11 Dec. Itu harus jadi angka sampul, bukan disembunyikan di data mentah.

## Nilai DrainWatch terhadap pola pemenang

### Yang sudah kuat

1. Nama kuat. DrainWatch pendek, menyebut bahaya dan aksinya, mudah diingat. Tidak perlu ganti nama.
2. Masalah nyata dan spesifik. LP dan holder pool long-tail Solana bisa kehilangan jalan keluar saat cadangan pergi. Ini risk dashboard yang secara resmi masuk track.
3. Data CoinGecko benar benar inti. Megafilter memilih universe, multi pools memberi snapshot, OHLCV memberi konteks harga. Tanpa CoinGecko produknya mati. Ini memenuhi kriteria data at work.
4. Solana jelas. Semua pool adalah pool DEX Solana dari endpoint onchain network solana, dengan alamat pool dan token Solana.
5. Bukti nyata ada. Alert VIDA/SOL dan USDC/JitoSOL pada 5 Dec, lalu ledger tumbuh menjadi 120 alert pada cek 11 Dec. Ini bukan data contoh.
6. Metodologi diterbitkan, termasuk batas CLMM dan pengecualian fee. Itu sejalan dengan lensa risiko.
7. Atribusi CoinGecko ada di header, footer, dan bawah tabel menurut README.
8. Video demo yang direncanakan 1 menit 58 detik, di bawah batas 3 menit, memakai tangkapan layar produk nyata, bukan mockup.

### Yang lemah di sampul

1. Sampul saat ini, bila screenshot drain board dipakai apa adanya, adalah tabel gelap padat. Di ukuran thumbnail, yang terbaca hanya DRAINWATCH dan beberapa chip merah. Cerita tidak terbaca dalam 3 detik.
2. Angka terbesar di screenshot justru angka yang paling meragukan, reserves on board $468 miliar. Itu merusak kepercayaan sebelum juri membaca apa pun.
3. Statistik sampul sudah basi, 4 ronde dan 4 alert. Produk terlihat seperti proyek semalam, padahal bukti operasinya sudah berhari hari.
4. Tidak ada wajah pengguna atau momen keputusan di sampul. Pemenang CoinGecko menjual momen, bertanya ke Siri, trading simulasi, menag bot. Sampul DrainWatch harus menjual momen, cadangan pool runtuh dan holder melihat nilai keluarnya menyusut.

Spesifikasi sampul yang disarankan, dimensi resmi belum terverifikasi:

1. Satu gambar poster, bukan screenshot tabel penuh.
2. Judul besar DrainWatch.
3. Satu kalimat di bawah judul: See Solana pool liquidity drain before the price chart explains it.
4. Visual utama satu kurva cadangan yang jatuh tajam, diambil dari data alert nyata, dengan label pool, persen drain, dan waktu.
5. Tiga angka bukti kecil di bawah, diperbarui pada hari submit: 150 pools watched, jumlah snapshot rounds, jumlah alerts caught. Angka harus sama dengan data live hari itu.
6. Satu kartu exit kecil: holder position worth before, worth at alert, difference. Ini hanya boleh tampil setelah rumus exit diperbaiki seperti di bawah.
7. Kredit kecil Data by CoinGecko API.
8. Warna tetap gelap dengan merah drain sebagai aksen, tetapi teks harus terbaca di thumbnail kecil. Uji dengan mengecilkan gambar sampai lebar sekitar 320 piksel. Bila judul, kalimat, dan kurva jatuh tidak terbaca, sampul belum lolos.

### Yang lemah di judul dan deskripsi

Judul situs saat ini DrainWatch, Drain Board. Itu bersih tetapi belum menjual track. Untuk submit, judul dan kalimat pertama harus menyebut pengguna, bahaya, dan bukti.

Kalimat satu baris yang disarankan untuk submit dan README:

DrainWatch watches 150 Solana DEX pools every 10 minutes and alerts holders and LPs when reserves drain fast, with the exit value they would have lost.

Versi lebih tajam untuk sampul:

Liquidity leaves first. DrainWatch catches it.

Lalu subjudul menjelaskan 150 pool, snapshot 10 menit, alert, dan exit consequence. Jangan pakai kata rug sebagai janji deteksi pasti. Cadangan bisa pergi karena LP menarik likuiditas secara sah, migrasi pool, atau penyeimbangan. Kata yang aman dan tetap kuat adalah liquidity drain, bukan rug detection. README saat ini menyebut classic rug signature. Itu klaim yang bisa diserang, karena alert USDC/JitoSOL belum tentu rug. Ganti bahasanya menjadi drain yang membuat jalan keluar menyusut, apa pun penyebabnya. Itu lebih jujur dan tetap menakutkan.

Deskripsi submit harus menjawab lima kriteria resmi secara eksplisit, satu baris per kriteria, seperti pembanding RangeLab. Juri tidak boleh menebak pemetaan itu sendiri.

### Yang lemah di bukti dan angka

Ini bagian paling menentukan di track Trading.

1. Exit consequence harus diperbaiki atau diberi label yang benar.
   Pilihan terbaik: tampilkan dua angka.
   Pertama, nilai posisi tetap. Misalnya token yang bernilai $1,000 pada baseline, berapa nilai keluarnya pada saat alert bila jumlah tokennya sama. Ini angka yang dirasakan holder.
   Kedua, biaya slippage untuk penjualan $100 dan $1,000 pada saat alert. Ini angka kualitas eksekusi.
   Bila hanya satu yang bisa ditampilkan sebelum submit, pilih nilai posisi tetap, karena itu cerita risikonya.
   Label saat ini, what a $100 or $1,000 sell would have returned at the alert moment versus an hour earlier, secara teknis bisa dipertahankan, tetapi kesan pertamanya menyesatkan. Di track yang lensanya angka benar, kesan menyesatkan sama buruknya dengan angka salah.

2. One sidedness harus dijelaskan dalam bahasa manusia di tempat angka itu tampil.
   Angka +459,0 persen harus ditemani arti, misalnya quote side left far faster than token side, atau dibatasi tampilannya dengan penanda di atas 100 persen dan tautan rumus. Jangan biarkan angka empat ratus persen berdiri sendiri.

3. Reserves on board harus diaudit.
   Cari pool penyebab total $468 miliar pada screenshot 5 Dec. Bila itu data CoinGecko yang kotor, saring outlier dan tulis aturan saringnya di metodologi. Bila total itu tidak bisa dipertahankan, hapus statistik itu dari papan. Satu angka mustahil bisa membatalkan kepercayaan ke semua angka lain.

4. Klaim cadence harus sesuai cakupan nyata.
   Tulis median snapshot interval dan coverage, misalnya snapshots every 10 minutes when the pipeline is running, with gaps shown on the board. Lebih baik lagi, tampilkan last snapshot age dan jumlah ronde 24 jam terakhir di papan. Juri trading menghargai sistem yang mengaku celahnya.

5. Alert harus dibedakan dari vonis.
   Setiap alert idealnya punya label penyebab yang belum diketahui, drain terdeteksi, bukan rug terdeteksi. Tambahkan tautan pool di GeckoTerminal atau explorer Solana agar juri bisa memeriksa sendiri. Tautan keluar itu bukti murah yang kuat.

6. Bukti operasi harus diperbarui.
   Screenshot README, angka di video, dan kalimat submit harus memakai keadaan terbaru yang sama. Jangan sampai README bilang 4 alert, situs live bilang 120 alert, dan video bilang 4 alert. Ketidakcocokan seperti itu dibaca sebagai paket yang tidak dirawat.

7. Jalur juri tanpa kunci harus paling depan.
   Urutan README yang disarankan: live site, apa yang dilihat dalam 30 detik, dry run offline tanpa kunci, npm test, baru setup kunci Analyst untuk pipeline penuh. Tambahkan satu perintah verifikasi bila memungkinkan, yang memeriksa data lokal dan mencetak jumlah ronde, alert, dan contoh exit yang cocok.

### Yang lemah di kegunaan minggu depan

Papan publik saja mudah dinilai sebagai analytics, bukan trading tool. Track resmi membedakan, bila orang terutama membaca hasilnya masuk Analytics, bila alat untuk trading atau mengelola uang masuk Trading. DrainWatch harus membuktikan dirinya alat keputusan, bukan bacaan.

Perbaikan termurah yang paling terasa, urut dari yang paling ringan:

1. Pencarian pool berdasarkan nama atau alamat di papan, agar LP bisa memeriksa poolnya sendiri dalam hitungan detik.
2. Watchlist lokal di browser, pool yang ditandai naik ke atas dan statusnya terlihat.
3. Tombol copy alert atau share alert, agar alert bisa dikirim ke grup LP.
4. Wallet read only yang menandai pool yang dipegang, sesuai catatan opsional di README. Ini paling kuat untuk Solana integration, tetapi hanya kerjakan bila tidak mengorbankan perbaikan angka dan sampul.
5. Ambang alert yang bisa diatur pengguna untuk watchlistnya.

Bila tidak ada satu pun yang sempat, deskripsi submit harus menyebut keputusan yang diambil dari papan ini secara konkret: LP memutuskan menarik likuiditas, holder memutuskan keluar lebih awal, treasury memutuskan tidak masuk pool yang sedang mengering. Tanpa itu, risiko salah track nyata.

## Urutan perbaikan konkret sebelum submit 15 Dec

Prioritas 1, kepercayaan angka, wajib:

1. Audit reserves on board dan pool outlier. Perbaiki atau hapus statistiknya.
2. Perbaiki exit consequence menjadi nilai posisi tetap, atau labeli ulang secara jujur sebagai slippage cost dan tambahkan nilai posisi tetap di kartu alert utama.
3. Jelaskan atau batasi tampilan one sidedness di atas 100 persen.
4. Ganti klaim rug signature dan around the clock menjadi bahasa drain dan cakupan yang bisa dibuktikan.
5. Samakan semua angka di README, screenshot, video, dan deskripsi submit pada hari submit.

Prioritas 2, sampul dan cerita, wajib:

1. Buat poster sampul sesuai spesifikasi di atas, uji keterbacaan thumbnail.
2. Kalimat pertama README dan submit memakai kalimat satu baris yang disarankan.
3. Tambahkan bagian Judging criteria, how DrainWatch maps, lima baris sesuai kriteria resmi.
4. Tambahkan bagian Assumptions and limits di README, ringkasan metodologi, bukan hanya tautan.
5. Perbarui 2 sampai 4 screenshot sesuai syarat resmi, memakai data terbaru.

Prioritas 3, aksi pengguna, pilih minimal satu:

1. Pencarian pool, atau
2. Watchlist lokal, atau
3. Copy dan share alert.
Wallet read only hanya bila tiga prioritas di atas sudah beres dan masih ada waktu uji.

Prioritas 4, demo 3 menit:

Struktur cerita yang disarankan, maksimal 3 menit:

1. Detik 0 sampai 15, masalah. Satu pool kehilangan sebagian besar cadangannya dalam sejam. Harga belum bercerita, cadangan sudah pergi.
2. Detik 15 sampai 45, papan. 150 pool, snapshot tiap 10 menit, peringkat drain, chip critical.
3. Detik 45 sampai 90, bukti. Satu alert nyata dibuka, cadangan sebelum dan sesudah, one sidedness dijelaskan, nilai posisi tetap sebelum dan saat alert.
4. Detik 90 sampai 120, keputusan. LP atau holder memakai angka itu untuk keluar atau tidak masuk. Tunjukkan pencarian atau watchlist bila sudah ada.
5. Detik 120 sampai 150, kepercayaan. Metodologi, batas CLMM, celah snapshot diakui, data CoinGecko, tautan pemeriksaan pool.
6. Detik 150 sampai 180, penutup. Live URL, repo, kalimat satu baris diulang.

Video saat ini 1 menit 58 detik dengan struktur yang sudah dekat. Yang harus berubah adalah angka terbaru dan exit consequence yang benar. Suara pemilik tidak perlu jadi langkah pertama. Narasi yang jelas dan angka yang benar lebih penting daripada siapa yang bersuara.

Prioritas 5, cek akhir sebelum submit:

1. Buka situs live dari jendela bersih, pastikan data terbaru tampil dan tidak ada banner demo.
2. Buka repo publik, pastikan tidak ada kunci, .env.example ada, README menjawab syarat resmi.
3. Putar video dari link submit, pastikan bisa dilihat tanpa login dan di bawah 3 menit.
4. Cocokkan angka sampul, README, video, dan situs live. Semua harus sama atau diberi tanggal yang jelas.
5. Pastikan atribusi Data by CoinGecko API terlihat di situs dan screenshot.
6. Pastikan hanya satu track, Trading and Financial Markets.

## Penutup

DrainWatch tidak perlu konsep baru. Konsepnya sudah berada di titik yang dicari track ini, risiko likuiditas yang terlihat sebelum harga bergerak. Yang menentukan sekarang adalah apakah paketnya terlihat seperti pemenang dalam 10 detik pertama dan apakah angkanya tahan diserang juri trading dalam 10 menit berikutnya.

Perbaiki angka exit, bersihkan angka mustahil, perbarui bukti operasi, buat poster sampul yang bercerita, dan beri pengguna satu aksi nyata. Lima hal itu adalah jarak DrainWatch dari entri bagus menjadi entri yang layak dikejar menang.
