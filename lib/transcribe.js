import { pipeline } from '@huggingface/transformers';
import { LANGUAGES, HttpError } from './languages.js';

// Runs Whisper locally (ONNX on CPU). The model is downloaded from Hugging Face
// on first use and cached under node_modules/@huggingface/transformers/.cache.
const ASR_MODEL = process.env.MEOW_ASR_MODEL || 'onnx-community/whisper-small';
export const SAMPLE_RATE = 16000;
const MAX_SECONDS = 60;

let asrPromise = null;
let asrState = 'idle'; // idle | loading | ready | error
let asrError = null;

function loadAsr() {
  if (!asrPromise) {
    asrState = 'loading';
    asrPromise = pipeline('automatic-speech-recognition', ASR_MODEL, { dtype: 'q8' })
      .then((asr) => {
        asrState = 'ready';
        return asr;
      })
      .catch((err) => {
        asrState = 'error';
        asrError = err.message;
        asrPromise = null; // allow a retry on the next request
        throw err;
      });
  }
  return asrPromise;
}

export function warmUp() {
  loadAsr().then(
    () => console.log(`Speech recognizer ready (${ASR_MODEL})`),
    (err) => console.error(`Speech recognizer failed to load: ${err.message}`),
  );
}

export function asrStatus() {
  return { state: asrState, model: ASR_MODEL, error: asrError };
}

// `buffer` holds little-endian float32 PCM samples, mono, 16 kHz.
export async function transcribe(buffer, language) {
  const lang = LANGUAGES[language];
  if (!lang) throw new HttpError(400, `Unsupported language: ${language}`);
  if (!buffer?.length || buffer.length % 4 !== 0) throw new HttpError(400, 'Expected raw float32 audio samples.');

  const samples = new Float32Array(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length));
  if (samples.length > SAMPLE_RATE * MAX_SECONDS) throw new HttpError(413, `Recordings are limited to ${MAX_SECONDS} seconds.`);
  if (samples.length < SAMPLE_RATE * 0.3) return { text: '' };
  if (rms(samples) < 0.003) return { text: '' }; // silence: Whisper would hallucinate text

  let asr;
  try {
    asr = await loadAsr();
  } catch (err) {
    throw new HttpError(503, `The speech recognizer could not be loaded: ${err.message}`);
  }
  const out = await asr(samples, { language: lang.whisper, task: 'transcribe', chunk_length_s: 30 });
  return { text: out.text.trim() };
}

function rms(samples) {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
}
