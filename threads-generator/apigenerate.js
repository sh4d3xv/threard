export default async function handler(req, res) {
  // Hanya izinkan metode POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method Not Allowed" } });
  }

  // Mengambil API Key rahasia dari pengaturan Vercel (Environment Variables)
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: { message: "GEMINI_API_KEY belum dipasang di pengaturan Vercel." }
    });
  }

  try {
    const model = "gemini-3-flash-preview";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const googleResponse = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });

    const data = await googleResponse.json();
    return res.status(googleResponse.status).json(data);
  } catch (error) {
    return res.status(500).json({
      error: { message: error.message || "Gagal menghubungi server Gemini." }
    });
  }
}