// Languages the app can teach / explain in.
// - promptName: more precise name used in prompts (defaults to name)
// - whisper: language name Whisper expects
// - bcp47: used by the browser's speech synthesis and `lang` attributes
// - romanization: how to romanize non-Latin scripts ('' for Latin-script languages)
// - cjk: written without spaces, so lengths are measured in characters
// - charsPerSecond: rough speaking speed, used to estimate audio duration
export const LANGUAGES = {
  es: { name: 'Spanish', whisper: 'spanish', bcp47: 'es-ES', romanization: '', cjk: false, charsPerSecond: 14 },
  fr: { name: 'French', whisper: 'french', bcp47: 'fr-FR', romanization: '', cjk: false, charsPerSecond: 14 },
  de: { name: 'German', whisper: 'german', bcp47: 'de-DE', romanization: '', cjk: false, charsPerSecond: 14 },
  it: { name: 'Italian', whisper: 'italian', bcp47: 'it-IT', romanization: '', cjk: false, charsPerSecond: 14 },
  pt: { name: 'Portuguese', whisper: 'portuguese', bcp47: 'pt-PT', romanization: '', cjk: false, charsPerSecond: 14 },
  en: { name: 'English', whisper: 'english', bcp47: 'en-US', romanization: '', cjk: false, charsPerSecond: 14 },
  nl: { name: 'Dutch', whisper: 'dutch', bcp47: 'nl-NL', romanization: '', cjk: false, charsPerSecond: 14 },
  pl: { name: 'Polish', whisper: 'polish', bcp47: 'pl-PL', romanization: '', cjk: false, charsPerSecond: 13 },
  tr: { name: 'Turkish', whisper: 'turkish', bcp47: 'tr-TR', romanization: '', cjk: false, charsPerSecond: 14 },
  ru: { name: 'Russian', whisper: 'russian', bcp47: 'ru-RU', romanization: 'Latin transliteration', cjk: false, charsPerSecond: 13 },
  uk: { name: 'Ukrainian', whisper: 'ukrainian', bcp47: 'uk-UA', romanization: 'Latin transliteration', cjk: false, charsPerSecond: 13 },
  zh: { name: 'Chinese', promptName: 'Mandarin Chinese (Simplified characters)', whisper: 'chinese', bcp47: 'zh-CN', romanization: 'pinyin with tone marks', cjk: true, charsPerSecond: 4.5 },
  ja: { name: 'Japanese', whisper: 'japanese', bcp47: 'ja-JP', romanization: 'Hepburn romaji', cjk: true, charsPerSecond: 7 },
  ko: { name: 'Korean', whisper: 'korean', bcp47: 'ko-KR', romanization: 'Revised Romanization', cjk: false, charsPerSecond: 6 },
};

export const LEVELS = {
  easy: 'beginner (CEFR A1-A2): short sentences, very common words, present tense mostly',
  medium: 'intermediate (CEFR B1): everyday topics, common past/future tenses, some connectors',
  hard: 'advanced (CEFR B2-C1): richer vocabulary, idioms, complex sentences and tenses',
};

export function language(code) {
  const lang = LANGUAGES[code];
  if (!lang) throw new HttpError(400, `Unsupported language: ${code}`);
  return { ...lang, name: lang.promptName ?? lang.name };
}

export function languageName(code) {
  return language(code).name;
}

export function levelDescription(level) {
  const desc = LEVELS[level];
  if (!desc) throw new HttpError(400, `Unsupported level: ${level}`);
  return desc;
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
