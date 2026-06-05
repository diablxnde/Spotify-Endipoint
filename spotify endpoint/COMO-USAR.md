# Endpoint "Tocando Agora" do Spotify — passo a passo

Este endpoint lê a faixa que está tocando na **sua** conta do Spotify e devolve um JSON
no formato que o widget do overlay entende. Você liga o overlay nele e a música real
aparece na cena Conversa (ou no widget avulso).

> **Conta:** funciona com Spotify **Free ou Premium** — para apenas *ler* o que está tocando, Premium **não** é obrigatório.
>
> O JSON devolvido é:
> ```json
> { "title": "...", "artist": "...", "albumArt": "https://...", "progressMs": 0, "durationMs": 0, "isPlaying": true }
> ```

Arquivos desta pasta:

| Arquivo | Para quê |
|---|---|
| `api/now-playing.js` | A função que roda na Vercel (o endpoint em si). |
| `get-refresh-token.mjs` | Roda **uma vez** no seu PC para pegar o *refresh token*. |
| `package.json` | Fixa a versão do Node na Vercel. |

---

## Passo 1 — Criar o app no Spotify

1. Acesse **https://developer.spotify.com/dashboard** e faça login.
2. Clique em **Create app**. Dê um nome qualquer (ex.: "Overlay Diablxnde").
3. Em **Redirect URI**, adicione **exatamente**:
   ```
   http://127.0.0.1:8888/callback
   ```
   > Use `127.0.0.1` (o Spotify **não aceita mais `localhost`**). Se a tela trocar sozinha para "localhost", apague e digite de novo `127.0.0.1`.
4. Em "Which API/SDKs", marque **Web API**. Salve.
5. Abra o app criado → **Settings**. Anote:
   - **Client ID**
   - **Client Secret** (clique em "View client secret").

---

## Passo 2 — Pegar o *refresh token* (uma vez só)

O *refresh token* é uma chave permanente ligada à sua conta. Você pega uma vez e guarda.

1. Instale o **Node.js** (versão 18 ou maior): https://nodejs.org — baixe o "LTS" e instale.
2. Abra o arquivo `get-refresh-token.mjs` num editor de texto e cole o seu **Client ID** e **Client Secret** nas duas linhas do topo:
   ```js
   const CLIENT_ID     = process.env.SPOTIFY_CLIENT_ID     || "COLE_SEU_CLIENT_ID";
   const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || "COLE_SEU_CLIENT_SECRET";
   ```
3. Abra o terminal **nesta pasta** e rode:
   ```
   node get-refresh-token.mjs
   ```
4. Vai aparecer um **link** no terminal. Abra-o no navegador, faça login no Spotify e clique em **Concordo / Agree**.
5. O navegador volta para uma página "Pronto!" e o **terminal imprime o refresh token**. Copie esse valor (a linha grande entre as barras `====`).

---

## Passo 3 — Subir o endpoint na Vercel (grátis)

A Vercel hospeda a função e te dá uma URL com **HTTPS** automático.

1. Crie uma conta em **https://vercel.com** (pode entrar com o GitHub).
2. Suba esta pasta (`spotify-endpoint`) para um **repositório no GitHub** e, na Vercel, clique em **Add New → Project → Import** o repositório.
   - *(Alternativa pelo terminal: instale com `npm i -g vercel`, rode `vercel` dentro desta pasta e siga as perguntas.)*
3. Antes de finalizar (ou depois, em **Settings → Environment Variables**), cadastre **3 variáveis**:

   | Nome | Valor |
   |---|---|
   | `SPOTIFY_CLIENT_ID` | seu Client ID |
   | `SPOTIFY_CLIENT_SECRET` | seu Client Secret |
   | `SPOTIFY_REFRESH_TOKEN` | o refresh token do Passo 2 |

4. Clique em **Deploy**. (Se cadastrou as variáveis depois, faça **Redeploy**.)
5. Sua URL final fica assim:
   ```
   https://SEU-PROJETO.vercel.app/api/now-playing
   ```

---

## Passo 4 — Testar

Abra essa URL direto no navegador:

- **Nada tocando:** aparece `{"title":"","artist":"",...,"isPlaying":false}`.
- **Tocando:** ponha uma música no Spotify, recarregue a página → deve aparecer o título, artista, capa, etc.

Se vier sempre vazio mesmo com música tocando, confira as 3 variáveis e refaça o Passo 2 (token).

---

## Passo 5 — Ligar ao overlay

Pegue a URL do endpoint (`https://SEU-PROJETO.vercel.app/api/now-playing`) e cole nos arquivos do overlay:

**Cena Conversa — `03-conversa.html` (linha 256):**
```js
const SPOTIFY = { mode:"json", jsonUrl:"https://SEU-PROJETO.vercel.app/api/now-playing", pollSeconds:5 };
```

**Widget avulso — `widget-spotify-diablxnde.html` (linha 98), se for usar em outras cenas:**
```js
const SPOTIFY = {
  mode: "json",
  jsonUrl: "https://SEU-PROJETO.vercel.app/api/now-playing",
  pollSeconds: 5
};
```

Salve e, no OBS, clique com o botão direito na **Fonte de Navegador** → **Atualizar cache da página atual**.

---

## Observações

- **CORS já está resolvido** no código (`Access-Control-Allow-Origin: *`). É por isso que precisa ser este endpoint próprio, e não a URL "crua" do Spotify.
- O **refresh token não expira** sozinho — só para de valer se você trocar a senha do Spotify, remover o app, ou gerar outro. Aí é só refazer o Passo 2 e atualizar a variável.
- `pollSeconds` é de quantos em quantos segundos o overlay consulta o endpoint. Padrão 5, mínimo 2. Não precisa ser baixo: a barra de progresso anda sozinha entre as consultas.
- Este código é só de **leitura** — ele não controla, pausa nem pula músicas. Só mostra o que está tocando.

> Prefere **Cloudflare Workers** (deploy direto pelo navegador, sem repositório no GitHub)? Posso te mandar a mesma coisa nesse formato — é só pedir.
