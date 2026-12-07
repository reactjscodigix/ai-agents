# Alpha — NVIDIA AI Chatbot (frontend only)

ChatGPT/Gemini-style chatbot built with React 19, Vite, Tailwind CSS 4 and the NVIDIA NIM API. No backend, no database — everything is stored in `localStorage`.

## Run

```bash
npm install
cp .env.example .env     # then put your key in VITE_NVIDIA_API_KEY
npm run dev              # http://localhost:5173
```

You can also paste the key in **Settings** (stored in this browser's localStorage and takes priority over `.env`).

## ⚠️ API key exposure

This is a **local development prototype**. Every `VITE_*` variable is embedded in the browser bundle, and a key saved in Settings lives in localStorage — anyone with access to the page can read it. **Never deploy this publicly with a private key.** For production, put a secure API proxy (that holds the key server-side) in front of NVIDIA and point the app at it. `.env` is git-ignored; the key is never logged and is excluded from settings exports.

## CORS and the dev proxy

`integrate.api.nvidia.com` does not return CORS headers, so browsers cannot call it directly. In dev, `vite.config.js` proxies `/nvidia-api` → `VITE_NVIDIA_BASE_URL`. This is dev-server config, not a backend, but it means `npm run build` output served statically will **not** be able to reach the API without your own proxy.

## Models

`src/data/models.js` is the registry. IDs were taken from `GET /v1/models` for the configured key; descriptions/capability tags are inferred from names. Some listed models may return 404 for your account — use **Test** on the Models page. There are no verified Image Generation or Reranking chat models in the list; add them with **Add custom model**. Several default models (e.g. Nemotron) stream `reasoning_content` first, shown in a collapsible "Reasoning" block; raise *Max tokens* if replies end empty.

## Features

Streaming chat with stop / regenerate / edit / copy / like; Markdown + highlighted code; conversations (rename, pin, archive, delete, search, export JSON/Markdown, import); model search/filter/enable/custom/test; prompt library; PDF/DOCX/TXT/CSV/XLSX text extraction (in-browser, up to 60k chars per file) and PNG/JPG image input — images are only sent to models flagged with image input, otherwise sending is blocked with an error; light (default) and dark theme; speech dictation where the browser supports it.

## Structure

`src/services/nvidiaService.js` (API + streaming), `src/context/AppContext.jsx` (state + persistence), `src/hooks/useChat.js`, `src/components`, `src/pages`, `src/utils`.
