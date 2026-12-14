THREADS GENERATOR — CLOUDFLARE PAGES

Struktur:
- index.html
- functions/api/apigenerate.js

Hosting:
Cloudflare Pages. Tidak menggunakan Vercel.

Deploy:
1. Buat repository GitHub baru, misalnya threads-generator.
2. Upload isi folder project ini ke root repository (index.html harus berada di root).
3. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
4. Pilih repository tersebut.
5. Framework preset: None.
6. Build command: kosongkan.
7. Build output directory: /
8. Deploy.

Pasang API key:
1. Buka project Pages → Settings → Variables and Secrets.
2. Tambahkan secret bernama GEMINI_API_KEYS.
3. Isi dengan satu atau beberapa API key, dipisahkan koma.
   Contoh format: KEY_PROJECT_A,KEY_PROJECT_B
4. Tambahkan variable GEMINI_MODELS (opsional), contoh:
   gemini-3-flash-preview,gemini-2.5-flash
5. Redeploy agar konfigurasi baru aktif.

Catatan kuota:
- Beberapa API key dari Google Cloud project yang sama biasanya berbagi kuota project.
- Untuk pool kuota terpisah, gunakan key dari project Google Cloud yang berbeda dan patuhi ketentuan Google.
- Backend mencoba kombinasi model/key lain saat terkena error kuota atau gangguan sementara.
- Fallback tidak bisa menambah kuota; kalau semua project mencapai batas, pengguna tetap harus menunggu reset atau memakai provider berbayar.
- Jangan pernah memasukkan API key ke index.html atau repository GitHub.

Endpoint frontend:
POST /api/apigenerate

Tes:
Setelah deploy, buka domain Pages dan coba generate satu konten. Endpoint hanya menerima POST.
