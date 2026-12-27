import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGUAGES, LEVELS, HttpError } from './lib/languages.js';
import { transcribe, warmUp, asrStatus } from './lib/transcribe.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MOCK = process.env.MEOW_MOCK === '1';

// MEOW_MOCK=1 swaps Claude for canned answers so the UI can be explored without an API key.
const tutor = MOCK ? await import('./lib/mock.js') : await import('./lib/tutor.js');

const app = express();
app.use(express.json({ limit: '200kb' }));
app.use(express.static(path.join(here, 'public')));
app.use('/fonts/press-start-2p', express.static(path.join(here, 'node_modules/@fontsource/press-start-2p/files')));
app.use('/fonts/courier-prime', express.static(path.join(here, 'node_modules/@fontsource/courier-prime/files')));

const route = (fn) => async (req, res) => {
  try {
    res.json(await fn(req));
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : err.message });
  }
};

function str(body, key, { max = 4000, optional = false } = {}) {
  const value = body?.[key];
  if (value == null || value === '') {
    if (optional) return '';
    throw new HttpError(400, `Missing "${key}".`);
  }
  if (typeof value !== 'string') throw new HttpError(400, `"${key}" must be text.`);
  if (value.length > max) throw new HttpError(413, `"${key}" is too long (max ${max} characters).`);
  return value;
}

function common(body) {
  const language = str(body, 'language', { max: 5 });
  const nativeLanguage = str(body, 'nativeLanguage', { max: 5 });
  const level = str(body, 'level', { max: 10, optional: true }) || 'medium';
  if (!LANGUAGES[language] || !LANGUAGES[nativeLanguage]) throw new HttpError(400, 'Unsupported language.');
  if (!LEVELS[level]) throw new HttpError(400, 'Unsupported level.');
  return { language, nativeLanguage, level };
}

function questionList(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 10) throw new HttpError(400, 'Invalid questions.');
  return value.map((q) => ({
    type: q?.type === 'choice' ? 'choice' : 'open',
    question: str(q, 'question', { max: 500 }),
    options: Array.isArray(q?.options) ? q.options.slice(0, 6).map(String) : [],
    answer: str(q, 'answer', { max: 500 }),
  }));
}

app.get('/api/status', (req, res) => {
  res.json({
    mock: MOCK,
    hasApiKey: MOCK || Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
    asr: asrStatus(),
    languages: Object.fromEntries(Object.entries(LANGUAGES).map(([code, l]) => [code, { name: l.name, bcp47: l.bcp47, charsPerSecond: l.charsPerSecond }])),
  });
});

app.post('/api/writing/check', route(({ body }) => tutor.checkWriting({
  ...common(body),
  topic: str(body, 'topic', { max: 300, optional: true }),
  text: str(body, 'text', { max: 3000 }),
})));

app.post('/api/speaking/phrase', route(({ body }) => tutor.generatePhrase({
  ...common(body),
  avoid: Array.isArray(body.avoid) ? body.avoid.slice(-10).map(String) : [],
})));

app.post('/api/speaking/transcribe', express.raw({ type: 'application/octet-stream', limit: '5mb' }),
  route((req) => transcribe(req.body, String(req.query.language))));

app.post('/api/speaking/analyze', route(({ body }) => tutor.analyzeSpeech({
  ...common(body),
  mode: body.mode === 'free' ? 'free' : 'phrase',
  target: str(body, 'target', { max: 500 }),
  transcript: str(body, 'transcript', { max: 3000, optional: true }),
})));

app.post('/api/listening/text', route(({ body }) => tutor.generateListening(common(body))));

app.post('/api/listening/answers', route(({ body }) => {
  const questions = questionList(body.questions);
  const answers = Array.isArray(body.answers) ? body.answers.map((a) => String(a ?? '').slice(0, 500)) : [];
  return tutor.checkAnswers({ ...common(body), text: str(body, 'text'), questions, answers });
}));

app.post('/api/listening/translation', route(({ body }) => {
  const targetLanguage = str(body, 'targetLanguage', { max: 5 });
  if (!LANGUAGES[targetLanguage]) throw new HttpError(400, 'Unsupported translation language.');
  return tutor.checkTranslation({
    ...common(body),
    targetLanguage,
    text: str(body, 'text'),
    translation: str(body, 'translation'),
  });
}));

app.listen(PORT, () => {
  console.log(`Meow-Lingo running at http://localhost:${PORT}${MOCK ? ' (mock tutor)' : ''}`);
  if (!MOCK && !process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.warn('Warning: ANTHROPIC_API_KEY is not set - checking and generating exercises will fail.');
  }
  if (process.env.MEOW_SKIP_ASR_WARMUP !== '1') warmUp();
});
