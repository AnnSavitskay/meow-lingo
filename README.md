# Meow-Lingo

A pixel-art language practice app with three skills:

- **Writing**: type a text about a topic and press **CHECK**. Your original text is shown with mistakes struck through in red and corrections in green, plus a numbered explanation for each one.
- **Speaking**: press **SPEAK**, read the phrase (or talk freely about a topic), then press **STOP**. The recording is transcribed and checked. You see the recognized text with mistakes underlined, a list of grammar and pronunciation issues, and scores for the hardest sounds.
- **Listening**: pick Easy, Medium or Hard and a new story is written for you and read aloud. Then answer the comprehension questions or translate the story into any supported language. Wrong answers and translation mistakes are highlighted, and you get a reference translation.

Supported languages: Spanish, French, German, Italian, Portuguese, English, Dutch, Polish, Turkish, Russian, Ukrainian, Chinese (Mandarin, Simplified), Japanese and Korean. Explanations and questions are written in the language picked under ⚙ Settings (English by default).

For Russian, Ukrainian, Chinese, Japanese and Korean, phrases and stories also come with a romanization (transliteration, pinyin with tone marks, Hepburn romaji, Revised Romanization). In Chinese speaking practice, likely tone errors are flagged as "tone" issues.

Adding a language: add an entry to `lib/languages.js` (Whisper must support it), a flag in `public/js/pixel.js`, starter phrases in `public/js/content.js`, and a placeholder in `public/js/writing.js`.

## Running it

Requirements: Node.js 20+ and a [Claude API key](https://platform.claude.com/).

```bash
npm install
ANTHROPIC_API_KEY=sk-ant-... npm start
# open http://localhost:3000
```

On the first start the server downloads the Whisper speech-recognition model (about 240 MB) into `node_modules/@huggingface/transformers/.cache`. Speaking checks wait for that download to finish. After that, the model loads from disk in a few seconds.

To look around without an API key, run `npm run mock`. A "demo mode" banner is shown and the tutor returns canned answers.

### Configuration (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | (none) | Claude API key (required for real feedback) |
| `PORT` | `3000` | HTTP port |
| `MEOW_MODEL` | `claude-opus-5-5` | Claude model used for corrections, stories and grading |
| `MEOW_ASR_MODEL` | `onnx-community/whisper-small` | Whisper model. `onnx-community/whisper-base` is smaller and faster but less accurate |
| `MEOW_MOCK` | (unset) | `1` = canned tutor answers, no API calls |
| `MEOW_SKIP_ASR_WARMUP` | (unset) | `1` = don't preload Whisper at startup |

## How it works

- `server.js` is an Express server that serves `public/` and the JSON API.
- `lib/tutor.js` holds every Claude call. Each call uses structured outputs (zod schemas in `lib/schemas.js`), so the UI always gets well-formed data. Server-side refusal fallback (`fallbacks: "default"`) is turned on. If a safety classifier declines a request, the API retries it on its recommended fallback model.
- `lib/transcribe.js` runs Whisper locally through transformers.js (ONNX, CPU). The browser records with `MediaRecorder`, converts the audio to 16 kHz mono samples, and sends them to `/api/speaking/transcribe`. Claude then compares the transcript with the target phrase.
- Listening audio uses the browser's built-in speech synthesis. Choose a voice under ⚙ Settings. If no voice is installed for a language, the app says so.
- Progress (XP, level, coins, hearts) and settings are stored in `localStorage`. Hearts are only a nudge: you lose one on a rough attempt, regain one on a great attempt, and they refill over time. They never block practice.

## Limitations

- **Pronunciation feedback is inferred from the transcript.** Whisper writes what it heard, so a mispronounced word often shows up as a different word (e.g. "vaño" for "baño"). Claude then explains it. This catches clear errors but is not phoneme-level scoring, and Whisper sometimes "autocorrects" slightly wrong sounds to the right word. The per-sound scores are estimates.
- Microphone access needs `http://localhost` or HTTPS.
- Voice quality in Listening depends on the voices your OS and browser provide. Chrome and Edge usually have good ones. On Windows, voices for Chinese, Japanese, Korean, Russian and other languages come with the language's speech pack (Settings → Time & language → Speech).
- Tone feedback for Mandarin is inferred the same way: if Whisper recognizes a character with a different tone, it's flagged as a tone issue. Whisper may also output Traditional characters; the tutor is told not to count script differences as mistakes.
