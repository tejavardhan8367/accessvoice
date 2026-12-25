# AccessVoice verification report

## Passed locally

- Production Vite build.
- Seven Node.js backend tests: supported actions/languages and length; Gemini REST payload and request header; translation and simplification response parsing using upstream test doubles; missing key/input/method/origin handling; upstream quota/config/network/timeout errors; blocked/truncated responses; best-effort rate limit.
- Production preview API returned HTTP 503 and explicit configuration guidance without a Gemini key.
- Chromium browser smoke tests: dashboard navigation, editable transcript, clipboard copy, clear, quick phrases, translation request, language selection and swapping, both AI result interfaces (test-only intercepted responses), missing-key error, service-worker controlled offline reload, offline AI gating, mobile-width layout checks, speech recognition start/interim/final/stop and permission error (browser API test doubles), text-to-speech play/pause/resume/stop (browser API test doubles), unsupported recognition manual-entry fallback.
- Desktop and mobile screenshots reviewed for readability, sizing and layout.

## Not yet verified

- Live Gemini output, translation quality and simplification quality: requires your own valid Gemini API key, model access and quota.
- Live microphone recognition and audible synthesis: requires a compatible browser, actual microphone and device voice.
- Actual Android installation and physical device compatibility: requires a deployed HTTPS URL and an Android device.
- Vercel production deployment: requires importing the source or CLI deployment with your own account and setting the server-side environment variable.
- This is not a formal WCAG conformance audit.

See the acceptance checklist in README.md for Day 2 verification on actual devices.
