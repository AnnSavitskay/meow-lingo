// Browser speech synthesis helpers.
import { state } from './state.js';

const synth = window.speechSynthesis;
export const ttsSupported = Boolean(synth);

export function voicesFor(bcp47) {
  if (!ttsSupported) return [];
  const prefix = bcp47.slice(0, 2).toLowerCase();
  return synth.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(prefix));
}

export function pickVoice(code, bcp47) {
  const voices = voicesFor(bcp47);
  const saved = voices.find((v) => v.voiceURI === state.voices[code]);
  if (saved) return saved;
  return voices.find((v) => v.lang.replace('_', '-') === bcp47) ?? voices[0] ?? null;
}

// Voices load asynchronously in some browsers.
export function onVoicesReady(fn) {
  if (!ttsSupported) return;
  if (synth.getVoices().length) fn();
  synth.addEventListener('voiceschanged', fn);
}

function utterance(text, code, bcp47, rate) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = bcp47;
  u.rate = rate;
  const voice = pickVoice(code, bcp47);
  if (voice) u.voice = voice;
  return u;
}

export function speakOnce(text, code, bcp47, rate = state.speechRate) {
  if (!ttsSupported) return;
  synth.cancel();
  synth.speak(utterance(text, code, bcp47, rate));
}

// Plays a text sentence by sentence so it can be paused, resumed and
// sought reliably (long single utterances get cut off in some browsers).
export class SentencePlayer {
  constructor(text, code, bcp47, { charsPerSecond = 14, onProgress, onSentence, onStateChange } = {}) {
    this.code = code;
    this.bcp47 = bcp47;
    this.charsPerSecond = charsPerSecond;
    this.sentences = text.match(/[^.!?…。！？]+(?:[.!?…。！？]+["»”’)」』]*|$)\s*/g)?.filter((s) => s.trim()) ?? [text];
    this.offsets = [];
    let acc = 0;
    for (const s of this.sentences) {
      this.offsets.push(acc);
      acc += s.length;
    }
    this.total = acc;
    this.index = 0;
    this.charInSentence = 0;
    this.playing = false;
    this.rate = 1;
    this.token = 0;
    this.cb = { onProgress, onSentence, onStateChange };
  }

  // Rough duration estimate from the language's typical speaking speed.
  get duration() {
    return this.total / (this.charsPerSecond * this.rate);
  }

  get progress() {
    if (!this.total) return 0;
    return Math.min(1, (this.offsets[this.index] ?? this.total) / this.total + this.charInSentence / this.total);
  }

  play() {
    if (this.index >= this.sentences.length) this.index = 0;
    this.playing = true;
    this.cb.onStateChange?.(true);
    this.speakCurrent();
  }

  pause() {
    this.playing = false;
    this.token += 1;
    synth.cancel();
    this.charInSentence = 0;
    this.cb.onStateChange?.(false);
    this.emit();
  }

  stop() {
    this.pause();
    this.index = 0;
    this.emit();
  }

  seek(fraction) {
    const target = fraction * this.total;
    let i = this.offsets.findIndex((o, k) => target < o + this.sentences[k].length);
    if (i < 0) i = this.sentences.length - 1;
    this.index = i;
    this.charInSentence = 0;
    if (this.playing) {
      this.token += 1;
      synth.cancel();
      this.speakCurrent();
    } else {
      this.emit();
    }
  }

  setRate(rate) {
    this.rate = rate;
    if (this.playing) this.seek(this.offsets[this.index] / this.total);
  }

  speakCurrent() {
    const token = ++this.token;
    const u = utterance(this.sentences[this.index], this.code, this.bcp47, this.rate);
    u.onboundary = (e) => {
      if (token !== this.token) return;
      this.charInSentence = e.charIndex;
      this.emit();
    };
    u.onend = () => {
      if (token !== this.token || !this.playing) return;
      this.charInSentence = 0;
      this.index += 1;
      if (this.index < this.sentences.length) {
        this.speakCurrent();
      } else {
        this.playing = false;
        this.cb.onStateChange?.(false);
      }
      this.emit();
    };
    u.onerror = (e) => {
      if (token !== this.token || e.error === 'interrupted' || e.error === 'canceled') return;
      this.playing = false;
      this.cb.onStateChange?.(false, e.error);
    };
    this.emit();
    synth.speak(u);
  }

  emit() {
    this.cb.onProgress?.(this.progress);
    this.cb.onSentence?.(this.playing ? this.index : -1);
  }
}
