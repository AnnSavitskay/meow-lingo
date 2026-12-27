import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { language as languageInfo, languageName, levelDescription, HttpError } from './languages.js';
import * as S from './schemas.js';

const MODEL = process.env.MEOW_MODEL || 'claude-opus-5-5';

let client;
function getClient() {
  client ??= new Anthropic();
  return client;
}

const SYSTEM = `You are the tutor inside Meow-Lingo, a playful pixel-art language-practice app whose mascots are cats.
You give precise, kind, level-appropriate feedback to language learners.
Rules:
- Only flag real mistakes. Never "correct" something that is already correct, and do not rewrite for style.
- Explanations are one short sentence that names the rule (e.g. "Ir is irregular: 'fui' is the preterite for yo.").
- The "feedback" field is a speech bubble for the cat mascot: at most 15 words, encouraging, honest about the result, optionally starting with a light cat word like "Purr!", "Meow!" or "Tail up!".
- Follow the language instructions in each request exactly.`;

async function ask(prompt, schema, effort) {
  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
      output_config: { effort, format: betaZodOutputFormat(schema) },
      // If a safety classifier declines, let the API retry on its recommended fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
  } catch (err) {
    throw toHttpError(err);
  }
  if (response.stop_reason === 'refusal') {
    throw new HttpError(422, 'The tutor declined to evaluate this text. Try different wording.');
  }
  if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
    throw new HttpError(502, 'The tutor returned an incomplete answer. Please try again.');
  }
  return response.parsed_output;
}

function toHttpError(err) {
  if (err instanceof Anthropic.AuthenticationError) {
    return new HttpError(401, 'Claude API key missing or invalid. Set ANTHROPIC_API_KEY and restart the server.');
  }
  if (err instanceof Anthropic.PermissionDeniedError) {
    return new HttpError(403, 'This API key is not allowed to use the configured model.');
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new HttpError(429, 'Too many requests to Claude right now. Wait a moment and try again.');
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new HttpError(503, 'Could not reach the Claude API. Check your internet connection.');
  }
  if (err instanceof Anthropic.APIError) {
    return new HttpError(502, `Claude API error (${err.status}): ${err.message}`);
  }
  // The SDK throws a plain Error before sending anything when no credentials are configured.
  if (/authentication method|apiKey|authToken/i.test(err?.message ?? '')) {
    return new HttpError(401, 'No Claude API key found. Set ANTHROPIC_API_KEY and restart the server.');
  }
  return err;
}

const clampScore = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const pick = (values, v) => (values.includes(v) ? v : values[0]);
const normSegments = (segments) => segments.map((s) => ({
  ...s,
  category: !s.changed ? 'none' : s.category !== 'none' && S.ENUMS.category.includes(s.category) ? s.category : 'grammar',
}));

const SEGMENT_RULES = `Segment rules:
- Split the text into consecutive segments. Concatenating every "original" must reproduce the text EXACTLY, character for character, including spaces, punctuation and line breaks.
- Keep changed segments as small as possible (usually one word or a short phrase). Put surrounding spaces in unchanged segments.
- Unchanged segment: corrected = original, changed = false, category = "none", explanation = "".
- Missing word: a changed segment with original = "" and corrected = the word to insert (category "missing_word"). Include the needed space in "corrected".
- Extra word: a changed segment with corrected = "" (category "extra_word").`;

export async function checkWriting({ language, nativeLanguage, level, topic, text }) {
  const lang = languageName(language);
  const native = languageName(nativeLanguage);
  const result = await ask(
    `A learner of ${lang} at ${levelDescription(level)} level wrote the text below${topic ? ` for the task "${topic}"` : ''}.

<learner_text>
${text}
</learner_text>

Correct every genuine error (grammar, agreement, verb forms, cases, particles, measure words, spelling or wrong characters, missing or wrong accents, wrong word choice, word order, meaning-changing punctuation).
Do not flag correct alternatives such as kana instead of kanji, or "е" instead of "ё".
${SEGMENT_RULES}
- "corrected_text": the full corrected text.
- "score": 0-100, how accurate the text is relative to its length (100 = no mistakes).
- If the text is not written in ${lang}, return it as one unchanged segment, score 0, and use the feedback to ask for ${lang}.
Write every explanation and the feedback in ${native}.`,
    S.WritingResult,
    'medium',
  );
  return { ...result, segments: normSegments(result.segments), score: clampScore(result.score) };
}

export async function analyzeSpeech({ language, nativeLanguage, level, mode, target, transcript }) {
  const lang = languageName(language);
  const native = languageName(nativeLanguage);
  const task = mode === 'phrase'
    ? `The learner was asked to read this ${lang} phrase aloud:\n<target>${target}</target>`
    : `The learner spoke freely in ${lang} about this topic: "${target}".`;
  const result = await ask(
    `${task}

An automatic speech recognizer (Whisper) transcribed the recording as:
<transcript>${transcript}</transcript>

The learner's level: ${levelDescription(level)}.

How to interpret the transcript:
- The recognizer writes what it heard. A word that differs from the expected word, but sounds similar, usually means a pronunciation problem (e.g. Spanish "vaño" for "baño" = b sound; Russian "мол" for "моль" = soft consonant; Japanese "おばさん" for "おばあさん" = vowel length).
- In Mandarin, a character with the same syllable but a different tone (e.g. 买 mǎi recognized for 卖 mài) means a tone error: use "tone".
- Wrong verb forms, agreement, cases, particles, or word order that the learner actually said are grammar problems.
- Recognizers drop or add punctuation and capitalization; never count those. Different spellings of the same sounds are never errors either: Traditional vs Simplified Chinese characters, kanji vs kana, digits vs number words, "е" vs "ё". Written accent marks are not audible, so only use "accent" when the word stress itself was clearly wrong (e.g. a different word was recognized because of stress).
${mode === 'phrase'
    ? '- Compare against the target phrase: missing words are "missing_word", added words are "extra_word".'
    : '- There is no target phrase: judge grammar and vocabulary, and flag recognized words that make no sense in context as likely mispronunciations, giving your best guess of the intended word in "expected".'}

Fill the fields:
- "recognized": the transcript split into consecutive runs, in order, so that joining every "text" reproduces the transcript exactly. Mark each run "ok", "pronunciation", "tone", "grammar", "accent" or "extra"; "expected" is the correct form for flagged runs and "" for ok runs.
- "issues": one entry per problem, with what was heard, what was expected, and an explanation that gives a concrete tip (mouth/tongue position for sounds).
- "sounds": the 2-4 sounds or sound pairs in ${mode === 'phrase' ? 'the target phrase' : 'what was said'} that are hardest for learners (e.g. Spanish "rr"; Russian "ы"; Mandarin "zh/z" or "3rd tone"; Korean "ㅓ/ㅗ"), each with a 0-100 score estimated from the evidence (100 = clearly correct) and a short tip.
- "corrected_text": what the learner should have said.
- "score": 0-100 overall.
- If the transcript is empty or unintelligible, return empty "recognized" and "issues", score 0, and use the feedback to ask the learner to try again closer to the microphone.
Write explanations, tips and feedback in ${native}.`,
    S.SpeakingResult,
    'medium',
  );
  return {
    ...result,
    score: clampScore(result.score),
    recognized: result.recognized.map((r) => ({ ...r, status: pick(S.ENUMS.status, r.status) })),
    issues: result.issues.map((i) => ({ ...i, type: pick(S.ENUMS.issueType, i.type) })),
    sounds: result.sounds.map((s) => ({ ...s, score: clampScore(s.score) })),
  };
}

const romanizationRule = (info) => (info.romanization
  ? `"romanization": the ${info.romanization} of the ${info.name} text.`
  : '"romanization": an empty string.');

export async function generatePhrase({ language, nativeLanguage, level, avoid = [] }) {
  const info = languageInfo(language);
  const length = info.cjk
    ? `${{ easy: '5-10', medium: '10-18', hard: '18-30' }[level] ?? '10-18'} characters`
    : `${{ easy: '3-6', medium: '6-10', hard: '10-16' }[level] ?? '6-10'} words`;
  const result = await ask(
    `Write one natural, useful ${info.name} phrase or sentence (${length}) for pronunciation practice at ${levelDescription(level)} level.
It should include at least one sound${language === 'zh' ? ' or tone combination' : ''} that is tricky for learners of ${info.name}.
${avoid.length ? `Do not repeat any of these: ${avoid.map((p) => `"${p}"`).join(', ')}.` : ''}
"translation" is its translation into ${languageName(nativeLanguage)}.
${romanizationRule(info)}`,
    S.Phrase,
    'low',
  );
  return { ...result, romanization: info.romanization ? result.romanization : '' };
}

const TOPICS = [
  'a trip to the market', 'a lost cat', 'a birthday party', 'a rainy weekend', 'a first day at work',
  'a visit to grandparents', 'cooking dinner', 'a football match', 'moving to a new city', 'a train journey',
  'a day at the beach', 'a concert', 'a job interview', 'a camping trip', 'learning to ride a bike',
  'a neighbour who plays the piano', 'a museum visit', 'a broken phone', 'a surprise guest', 'planting a garden',
];

export async function generateListening({ language, nativeLanguage, level }) {
  const info = languageInfo(language);
  const lang = info.name;
  const native = languageName(nativeLanguage);
  const length = info.cjk
    ? `${{ easy: '90-130', medium: '170-230', hard: '280-350' }[level] ?? '170-230'} characters`
    : `${{ easy: '50-70', medium: '90-120', hard: '140-180' }[level] ?? '90-120'} words`;
  const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
  const result = await ask(
    `Write an original short story in ${lang} about ${topic}, for listening practice at ${levelDescription(level)} level.
- "title": a short title in ${lang}.
- "text": ${length} of natural ${lang}, suitable to be read aloud. Use named people and concrete details (places, foods, times) that questions can ask about.
- "questions": exactly 4 comprehension questions written in ${native}, in story order:
  - 3 questions with type "choice": exactly 3 plausible "options" each (in ${native}); "answer" must be the exact text of the correct option.
  - 1 question with type "open" (last): "options" is empty and "answer" is a short model answer in ${native}.
- ${romanizationRule(info)}`,
    S.ListeningText,
    'low',
  );
  if (!info.romanization) result.romanization = '';
  result.questions = result.questions.map((q) => ({ ...q, type: q.options.length ? 'choice' : 'open' }));
  for (const q of result.questions) {
    if (q.type === 'choice' && !q.options.includes(q.answer)) {
      throw new HttpError(502, 'The generated questions were inconsistent. Please try again.');
    }
  }
  return result;
}

export async function checkAnswers({ language, nativeLanguage, text, questions, answers }) {
  const native = languageName(nativeLanguage);
  const items = questions.map((q, i) => ({
    number: i + 1,
    type: q.type,
    question: q.question,
    options: q.options,
    answer_key: q.answer,
    learner_answer: answers[i] ?? '',
  }));
  const result = await ask(
    `A learner listened to this ${languageName(language)} text (without seeing it) and answered comprehension questions.

<text>
${text}
</text>

<questions>
${JSON.stringify(items, null, 2)}
</questions>

Grade each question in order; return exactly ${items.length} results.
- "choice": correct only if learner_answer equals answer_key.
- "open": correct if the learner's answer conveys the same information as the answer key; ignore spelling mistakes and accept answers in any language. An empty answer is wrong.
- "correct_answer": the answer key (for open questions you may phrase it naturally).
- "explanation": one sentence pointing to what the text actually says, quoting the relevant words in the original language when helpful.
Write explanations and feedback in ${native}.`,
    S.QuestionsResult,
    'medium',
  );
  if (result.results.length !== questions.length) {
    throw new HttpError(502, 'The tutor graded the wrong number of questions. Please try again.');
  }
  // Multiple-choice grading is deterministic; never let the model overrule it.
  const results = result.results.map((r, i) => (
    questions[i].type === 'choice'
      ? { ...r, correct: answers[i] === questions[i].answer, correct_answer: questions[i].answer }
      : r
  ));
  return { ...result, results };
}

export async function checkTranslation({ language, nativeLanguage, targetLanguage, text, translation }) {
  const result = await ask(
    `A learner listened to this ${languageName(language)} text (without seeing it) and translated it into ${languageName(targetLanguage)}.

<source_text>
${text}
</source_text>

<learner_translation>
${translation}
</learner_translation>

Mark the problems in the learner's translation: mistranslated words or phrases (category "vocabulary"), grammar or spelling errors in ${languageName(targetLanguage)}, and content they left out (category "missing_word", inserting the missing content). Do not penalize valid alternative translations or free but faithful wording.
${SEGMENT_RULES}
- "missed_meaning": short notes on ideas from the source that the translation omits or gets wrong (empty if none).
- "reference_translation": a natural, faithful ${languageName(targetLanguage)} translation of the full source text.
- "score": 0-100 for how much of the meaning was conveyed correctly.
Write explanations, notes and feedback in ${languageName(nativeLanguage)}.`,
    S.TranslationResult,
    'medium',
  );
  return { ...result, segments: normSegments(result.segments), score: clampScore(result.score) };
}
