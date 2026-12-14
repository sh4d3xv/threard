const DEFAULT_MODELS = ["gemini-3-flash-preview", "gemini-2.5-flash"];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function splitEnv(value, fallback = []) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function onRequestPost({ request, env }) {
  const keys = splitEnv(env.GEMINI_API_KEYS || env.GEMINI_API_KEY);
  const models = splitEnv(env.GEMINI_MODELS, DEFAULT_MODELS);

  if (!keys.length) {
    return json({
      error: { message: "API Gemini belum dikonfigurasi. Tambahkan GEMINI_API_KEYS di Cloudflare Pages." }
    }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 8 * 1024 * 1024) {
    return json({ error: { message: "Request terlalu besar. Kurangi ukuran foto." } }, 413);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: { message: "Format request JSON tidak valid." } }, 400);
  }

  const product = String(body.product || "").trim().slice(0, 160);
  const details = String(body.details || "").trim().slice(0, 1200);
  const productUrl = String(body.url || "").trim().slice(0, 500);
  const style = String(body.style || "Santai dan natural").slice(0, 120);
  const count = Math.min(5, Math.max(1, Number(body.count) || 3));

  if (!product) {
    return json({ error: { message: "Nama produk wajib diisi." } }, 400);
  }

  const prompt = `Kamu adalah copywriter affiliate Shopee Indonesia yang menulis konten untuk Threads. Buat ${count} variasi konten dalam Bahasa Indonesia.
Produk: ${product}
Detail yang diberikan pengguna: ${details || "Tidak ada detail tambahan."}
Link produk: ${productUrl || "Tidak tersedia."}
Gaya: ${style}

Ketentuan:
- Buat hook/pembuka yang menarik dan terasa natural untuk Threads.
- Fokus pada manfaat yang didukung informasi yang diberikan.
- Jangan mengarang harga, diskon, rating, stok, bahan, atau spesifikasi.
- Jangan mengklaim sudah mencoba produk jika tidak ada informasi itu.
- Sertakan CTA ringan untuk cek produk di Shopee.
- Jika link tersedia, cantumkan link tersebut pada tiap variasi.
- Pisahkan setiap variasi dengan judul VARIASI 1, VARIASI 2, dan seterusnya.
- Hindari spam hashtag dan klaim berlebihan.`;

  const parts = [{ text: prompt }];
  const image = body.image;
  if (image && typeof image.data === "string") {
    if (!["image/jpeg", "image/png", "image/webp"].includes(image.mimeType)) {
      return json({ error: { message: "Format foto harus JPG, PNG, atau WEBP." } }, 400);
    }
    if (image.data.length > 7_200_000) {
      return json({ error: { message: "Foto terlalu besar. Maksimal 5 MB." } }, 413);
    }
    parts.push({
      inline_data: { mime_type: image.mimeType, data: image.data }
    });
  }

  // Try configured keys/models in sequence. Use keys from separate Google projects
  // if you need genuinely separate quota pools.
  let lastStatus = 502;
  let lastMessage = "Semua konfigurasi Gemini gagal. Coba lagi nanti.";

  for (const model of models) {
    for (const key of keys) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": key
            },
            body: JSON.stringify({
              contents: [{ role: "user", parts }],
              generationConfig: { temperature: 0.85, maxOutputTokens: 3000 }
            })
          }
        );

        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          const text = (data?.candidates?.[0]?.content?.parts || [])
            .map((part) => part.text || "")
            .join("\n")
            .trim();

          if (text) return json({ text, model });
          lastStatus = 502;
          lastMessage = "Gemini tidak mengembalikan teks.";
          continue;
        }

        lastStatus = response.status;
        lastMessage = data?.error?.message || `Gemini mengembalikan HTTP ${response.status}.`;

        // Only rotate on temporary/quota/model availability errors.
        if (![404, 429, 500, 502, 503, 504].includes(response.status)) {
          return json({ error: { message: lastMessage } }, response.status);
        }
      } catch {
        lastStatus = 502;
        lastMessage = "Gagal menghubungi Gemini. Periksa koneksi atau coba lagi.";
      }
    }
  }

  if (lastStatus === 429) {
    return json({
      error: {
        message: "Kuota Gemini sedang habis atau terkena rate limit di semua konfigurasi. Coba lagi nanti atau tambahkan key dari project Google lain."
      }
    }, 429);
  }

  return json({ error: { message: lastMessage } }, lastStatus);
}

