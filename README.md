# AccessVoice – Communication Without Barriers

**Your Voice. Your Words. Your Connection.**

AccessVoice is a mobile-first communication accessibility application. It supports people who have speech, hearing, language or communication difficulties, without accounts, payments or a database.

## Features

- **Speech to Text:** browser-native speech recognition with live interim text, editable finalized transcript, recording status, start/stop/clear, copy, read-aloud and manual entry fallback.
- **Text to Speech:** browser SpeechSynthesis with available device voices, language selection, play/pause/resume/stop and quick English phrases.
- **AI Translator:** real Google Gemini translation with automatic source language detection or a selected source language. Includes English, Hindi, Telugu, Tamil, Kannada and Malayalam, language swapping, copy and read-aloud.
- **Simplify My Message:** real Gemini-powered simplification with meaning-preservation instructions, copy and selectable read-aloud language.
- **Progressive Web App:** installable manifest and icons, versioned offline app-shell cache, offline status and offline fallback HTML. AI requests are never cached.
- Keyboard-accessible native controls, visible focus states, labelled inputs, descriptive errors and responsive layouts.

## Quick start (Windows, macOS, Linux)

Install [Node.js](https://nodejs.org/) 22 LTS or 24 LTS. Open a terminal in this folder (the one containing `package.json`).

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite (usually http://127.0.0.1:5173/). Speech recognition requires a secure context (HTTPS or localhost) and microphone permission. The speech features do not need a Gemini key. Recognition depends on your browser and may need internet access, while synthesis depends on installed voices.

### Configure Google Gemini

1. Open [Google AI Studio – API keys](https://aistudio.google.com/apikey), select/create a Google project and create an API key.
2. Copy `.env.example` to `.env.local` using File Explorer or your terminal:

   **Windows PowerShell**

   ```powershell
   Copy-Item .env.example .env.local
   ```

   **macOS/Linux**

   ```bash
   cp .env.example .env.local
   ```

3. Edit `.env.local`:

   ```dotenv
   GEMINI_API_KEY=your_real_key_here
   GEMINI_MODEL=gemini-3.8-flash
   ```

   The model is configurable because model names, availability, access and pricing change. If the default is unavailable, select a current text-generation model with `generateContent` support from [Gemini's model list](https://ai.google.dev/gemini-api/docs/models).

4. Restart `npm run dev`. Send a message from AI Translator or Simplify My Message. Without the key, the backend returns HTTP 503 with configuration instructions. It does not generate simulated translations.

**Do not** paste the API key into React files, GitHub, screenshots or frontend environment variables beginning with `VITE_`. `.env.local` is ignored by Git.

## Run the production build

```bash
npm run build
npm run preview
```

Open the URL printed by Vite (usually http://127.0.0.1:4173/). The production preview serves the optimized frontend and the same API handler through a Vite middleware. Production hosting uses the separate Vercel function. The service worker is intentionally disabled in development and runs in production preview and Vercel. After visiting the production app online once, wait for the service worker to install; then reload offline to test the cached interface.

The first installation of the app shell needs an internet connection. The fallback document handles a network failure when the installed shell is not available. Updates activate after existing app tabs are closed, then reopen the app to load the fresh version. Speech recognition and non-local device voices may still require connectivity. AI translation and simplification always require internet.

## Deployment: GitHub and Vercel

### 1. Push to GitHub

Create an empty repository named `accessvoice` at [GitHub](https://github.com/new). Do not initialize the remote repository with its own README. In the extracted project root:

```bash
git init
git add .
git commit -m "Build AccessVoice accessibility app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/accessvoice.git
git push -u origin main
```

If Git asks for your name/email, set `git config user.name "Your Name"` and `git config user.email "you@example.com"`. Authenticate with your own GitHub account. Do not commit any `.env.local` file. The source ZIP includes an already-built `dist/` for convenience but Git ignores it; Vercel builds its own copy.

### 2. Deploy on Vercel

1. Sign in at [Vercel](https://vercel.com/new), choose **Add New → Project**, and import the GitHub repository.
2. Keep **Framework Preset: Vite**, **Root Directory:** the folder containing `package.json`, **Build Command:** `npm run build`, **Output Directory:** `dist`. These are also defined in `vercel.json`. Choose Node 22.x or 24.x.
3. Under **Environment Variables**, add `GEMINI_API_KEY` with your actual key. Optionally add `GEMINI_MODEL` with your chosen available model (the default is `gemini-3.8-flash`). Enable the environments you plan to use, e.g. Production and Preview. Treat the API key as a secret.
4. Select **Deploy**. When the deployment succeeds, open your generated HTTPS domain.
5. Verify `/api/assist` returns HTTP 405 for a GET request, then test both AI tools from the app. Vercel serves `api/assist.js` as a Node.js Function. No separate server or database is required. If adding environment variables after deployment, redeploy to apply them.

The app uses hash-based navigation, so refreshing a feature does not require a server-side SPA rewrite.

**Alternative CLI:** after installing/authenticating with the Vercel CLI, run `vercel` to link the project, set secrets in the Vercel dashboard, then run `vercel --prod`.

### 3. Install on Android

Open the deployed HTTPS URL in Chrome or another supported browser. Open the browser menu and choose **Install app** or **Add to Home screen**. The AccessVoice header's **Install app** button uses the browser install prompt when available; otherwise it provides instructions. On iOS Safari, use **Share → Add to Home Screen**. The browser decides when installation is available.

## How to use

| Tool | Steps |
| --- | --- |
| Speech to Text | Choose speaking language → Start listening → grant permission → speak → Stop → edit, copy, read aloud or clear. Interim recognition is displayed separately from the editable finalized text. |
| Text to Speech | Type or choose a phrase → choose language and voice → Play message → Pause, Resume or Stop. |
| AI Translator | Choose From and To → enter text → Translate message → review result → Copy or Read aloud. |
| Simplify My Message | Enter text → select its language or Detect language → Simplify message → review result → choose read-aloud language → Copy or Read aloud. |

Drafts are preserved in React state while switching between screens but are not saved after a full page reload. Verify AI results before communicating important medical, legal, financial or safety instructions.

## Architecture

```text
accessvoice/
├── api/assist.js                 Vercel Node function entry point
├── server/assist.js              Request validation, rate limit, Gemini REST call
├── shared/languages.js           Language names/locales and text limits
├── public/
│   ├── icons/                    192px, 512px and maskable PNG icons
│   ├── manifest.webmanifest
│   ├── offline.html
│   └── service-worker.js
├── src/
│   ├── components/ui.jsx          Reusable accessible controls
│   ├── hooks/                     Native browser speech APIs
│   ├── pages/                     Dashboard and four feature screens
│   ├── App.jsx                    Navigation, drafts, install, connection state
│   ├── App.css                    Responsive styling
│   └── main.jsx
├── scripts/generate-icons.py       Optional original icon generation
├── tests/                         API unit tests and browser smoke test
├── dist/                          Built production assets and precache manifest
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── vercel.json
└── vite.config.js                 Local API middleware and PWA build manifest
```

No Gemini SDK is necessary: server code uses Node's built-in fetch with the secret in the `x-goog-api-key` header.

Frontend → POST `/api/assist` → validate and rate-limit → Google Gemini `generateContent` → return `{ result }` or meaningful `{ error }`.

The backend accepts the following JSON bodies:

```json
{"action":"translate","text":"Good morning","source":"en","target":"te"}
```

```json
{"action":"simplify","text":"Please proceed to the designated location.","language":"auto"}
```

Supported codes: `en`, `hi`, `te`, `ta`, `kn`, `ml`; `auto` is supported for source and simplification message language, not the translation destination.

## Security and privacy

- The key lives only on the server. There are no AI-response caches, transcript databases, analytics or login.
- API accepts only JSON POST, checks allowed actions, language codes, origin (for browser requests), and text size (4,000 characters). A 64 KiB body cap and timeout constrain requests. Gemini failures are surfaced without exposing provider debug data.
- The endpoint uses a **best-effort in-memory** 15 requests/minute per client per warm function instance. It is not a global quota or authentication mechanism. For a public launch, configure provider quota/budget alerts and a Vercel Firewall rate limit where available to protect your key and costs. Restrict the Gemini key to the intended API if your Google project supports it.
- Browser speech services and Google Gemini may process the content sent to them. Avoid sharing sensitive personal details. Consult Google's and your browser provider's privacy terms.
- This is an assistive tool, not an emergency or medical communication guarantee. AI results should be checked by a person.

## Tests

```bash
npm test
npm run build
```

Node's test runner validates request parsing, missing key handling, exact Gemini request structure, mocked upstream success for both AI tasks, error/rate limit handling, and rejected output. The test doubles live only in tests, not runtime application code.

For optional browser automation, start `npm run preview` in one terminal, then use Python with Playwright and an installed Chromium browser:

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/browser-smoke.py
```

Set `CHROMIUM_PATH` if using a system browser binary instead of Playwright-managed Chromium. The browser test uses speech API test doubles (not real voice or microphone input) and intercepted AI results only for control and UI behavior. Run the live tests below separately.

### Deployment / real-device acceptance checklist

- [ ] Android Chrome: install from browser and launch from home screen.
- [ ] Desktop Chrome/Edge and Android Chrome: allow microphone permission, speak in English/Telugu, observe interim and final transcript, stop, edit, clear.
- [ ] Deny microphone permission; confirm the error and manual input fallback.
- [ ] Text to Speech: select a supported device voice and hear playback; pause, resume, stop. Check each required language on the target device.
- [ ] With real Gemini credentials: translate English → Telugu, Hindi → English, Tamil/Kannada/Malayalam as applicable; simplify a multi-sentence message; verify meaning.
- [ ] Simulate poor network or quota error; verify useful feedback and retry.
- [ ] Open online once, then go offline and relaunch: shell loads, AI is unavailable, typed communication remains possible.
- [ ] Test keyboard tab order, visible focus, screen-reader announcements, contrast, desktop and 320px–430px mobile widths.

Speech recognition availability (and continuous recognition) varies widely across browsers. On unsupported browsers, type the message instead. Voice availability and accurate pronunciation depend on the operating system; install local voices if needed. Some devices have unreliable pause/resume support for speech synthesis. Test with the intended users and languages before relying on the application.

## Future improvements

Add optional saved phrases with consent, user-selectable visual contrast/font scale, improved language-specific voice guidance, accessibility audits with assistive technology and real users, robust distributed rate limits for a larger public rollout, and an offline recognition option where supported.

## Reference

- [Gemini API documentation](https://ai.google.dev/api/generate-content)
- [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
