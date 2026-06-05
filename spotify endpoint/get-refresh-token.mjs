// ============================================================
//  Pegar o REFRESH TOKEN do Spotify  ·  use UMA vez só
//  Requer Node 18+ (tem fetch nativo). Sem instalar nada.
//
//  ANTES de rodar:
//   1) No painel do Spotify (developer.spotify.com/dashboard), no SEU app,
//      registre EXATAMENTE este Redirect URI:
//            http://127.0.0.1:8888/callback
//      (use 127.0.0.1 — o Spotify NÃO aceita mais "localhost".)
//   2) Cole abaixo o seu Client ID e Client Secret
//      (ou defina nas variáveis de ambiente SPOTIFY_CLIENT_ID / SECRET).
//
//  RODAR:   node get-refresh-token.mjs
//  Depois é só abrir o link que aparecer, clicar em "Concordo",
//  e copiar o refresh_token impresso no terminal.
// ============================================================

import http from "node:http";

const CLIENT_ID     = process.env.SPOTIFY_CLIENT_ID     || "d8e06c208ea34dd18a29d2088e3a6b6f";
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || "8df2d77ae92c4430a263c411774b775d";

const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPE = "user-read-currently-playing user-read-playback-state";

const authUrl = "https://accounts.spotify.com/authorize?" + new URLSearchParams({
  client_id: CLIENT_ID,
  response_type: "code",
  redirect_uri: REDIRECT_URI,
  scope: SCOPE,
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  if (url.pathname !== "/callback") { res.writeHead(404); res.end(); return; }

  const code = url.searchParams.get("code");
  const err = url.searchParams.get("error");
  if (err || !code) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Erro na autorização: " + (err || "veio sem 'code'"));
    return;
  }

  try {
    const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64");
    const r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT_URI,
      }),
    });
    const j = await r.json();

    if (!j.refresh_token) {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Não veio refresh_token. Resposta do Spotify:\n" + JSON.stringify(j, null, 2));
      console.error("Resposta:", j);
      return;
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end("<h2>Pronto! Pode fechar esta aba.</h2><p>Copie o refresh_token que apareceu no terminal.</p>");

    console.log("\n==================== REFRESH TOKEN ====================\n");
    console.log(j.refresh_token);
    console.log("\n=======================================================\n");
    console.log("Guarde isso em SPOTIFY_REFRESH_TOKEN no seu endpoint (Vercel).\n");
    setTimeout(() => process.exit(0), 400);
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Falha ao trocar o code: " + e.message);
    console.error(e);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("\nAbra este link no navegador, faça login e clique em 'Concordo':\n");
  console.log(authUrl + "\n");
});
