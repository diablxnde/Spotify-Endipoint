// ============================================================
//  "Tocando Agora" do Spotify  ·  overlay Diabo (@diablxnde)
//  Endpoint serverless (Vercel) — devolve a faixa atual da SUA
//  conta no formato que o widget do overlay espera:
//     { title, artist, albumArt, progressMs, durationMs, isPlaying }
//
//  Defina 3 variáveis de ambiente no painel da Vercel:
//     SPOTIFY_CLIENT_ID
//     SPOTIFY_CLIENT_SECRET
//     SPOTIFY_REFRESH_TOKEN
//  (veja COMO-USAR.md)
// ============================================================

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const NOW_PLAYING_URL = "https://api.spotify.com/v1/me/player/currently-playing";

// Troca o refresh_token (permanente) por um access_token temporário.
async function getAccessToken() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  const basic = Buffer.from(`${id}:${secret}`).toString("base64");

  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refresh,
    }),
  });
  if (!r.ok) throw new Error("Falha ao renovar token: " + r.status);
  const j = await r.json();
  return j.access_token;
}

module.exports = async function handler(req, res) {
  // CORS — libera o widget (rodando dentro do OBS) a buscar este endereço.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();

  // resposta padrão de "nada tocando" (também usada em qualquer erro,
  // para nunca quebrar o widget — ele só mostra "Nada tocando").
  const idle = { title: "", artist: "", albumArt: "", progressMs: 0, durationMs: 0, isPlaying: false };

  try {
    const token = await getAccessToken();
    const r = await fetch(NOW_PLAYING_URL, {
      headers: { Authorization: `Bearer ${token}` },
    });

    // 204 = nada tocando agora; >=400 = sem permissão / erro -> idle.
    if (r.status === 204 || r.status >= 400) return res.status(200).json(idle);

    const d = await r.json();
    if (!d || !d.item) return res.status(200).json(idle); // anúncio / vazio

    const item = d.item;
    const imgs = (item.album && item.album.images) || item.images || [];
    const out = {
      title: item.name || "",
      artist: item.artists
        ? item.artists.map((a) => a.name).join(", ")
        : (item.show ? item.show.name : ""),               // fallback p/ podcast
      albumArt: (imgs[0] && imgs[0].url) || "",
      progressMs: d.progress_ms || 0,
      durationMs: item.duration_ms || 0,
      isPlaying: d.is_playing === true,
    };
    return res.status(200).json(out);
  } catch (e) {
    return res.status(200).json(idle);
  }
};
