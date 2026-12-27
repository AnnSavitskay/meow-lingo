import { getJSON } from './api.js';
import { initListening } from './listening.js';
import { cat, flag, icon } from './pixel.js';
import { initSpeaking } from './speaking.js';
import { MAX_HEARTS, onChange, refillHearts, resetProgress, state, update, xpForNextLevel } from './state.js';
import { onVoicesReady, voicesFor } from './tts.js';
import { $, levelPicker, toast } from './ui.js';
import { initWriting } from './writing.js';

const FALLBACK_LANGUAGES = { es: { name: 'Spanish', bcp47: 'es-ES', charsPerSecond: 14 }, en: { name: 'English', bcp47: 'en-US', charsPerSecond: 14 } };

const status = await getJSON('/api/status').catch(() => ({ languages: FALLBACK_LANGUAGES, hasApiKey: true, asr: {} }));
const languages = status.languages;
if (!languages[state.language]) state.language = 'es';
if (!languages[state.nativeLanguage]) state.nativeLanguage = 'en';

const ctx = {
  languages,
  status,
  languageName: () => languages[state.language].name,
  bcp47: () => languages[state.language].bcp47,
  charsPerSecond: () => languages[state.language].charsPerSecond ?? 14,
  activeSkill: () => state.skill,
};

// ---------- Static pixel art ----------
document.querySelectorAll('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon, Number(el.dataset.scale) || 5, el.dataset.color);
});
$('#logo-cat').innerHTML = cat('orange', 'idle', 5);
$('#coin-icon').innerHTML = icon('coin', 4);
$('#settings-btn').innerHTML = icon('gear', 4, '#ffffff');

// ---------- Header ----------
const langSelect = $('#language');
langSelect.innerHTML = Object.entries(languages).map(([code, l]) => `<option value="${code}">${l.name}</option>`).join('');

function renderHeader() {
  refillHearts();
  langSelect.value = state.language;
  $('#flag').innerHTML = flag(state.language, 5);
  $('#hearts').innerHTML = Array.from({ length: MAX_HEARTS }, (_, i) => `<span class="${i < state.hearts ? '' : 'lost'}">${icon('heart', 5)}</span>`).join('');
  $('#coins').textContent = state.coins;
  $('#player-level').textContent = state.playerLevel;
  const need = xpForNextLevel(state.playerLevel);
  $('#xp-text').textContent = `${state.xp}/${need} XP`;
  $('#xp-fill').style.width = `${(100 * state.xp) / need}%`;
}
onChange(renderHeader);
setInterval(renderHeader, 60_000);

// ---------- Panels ----------
const panels = {
  writing: initWriting(ctx),
  speaking: initSpeaking(ctx),
  listening: initListening(ctx),
};

const pickerSyncs = [...document.querySelectorAll('.level-slot')].map((slot) => levelPicker(slot, () => {
  pickerSyncs.forEach((sync) => sync());
  Object.values(panels).forEach((p) => p.onLevel?.());
}));

function showSkill(skill) {
  if (!panels[skill]) skill = 'writing';
  const prev = state.skill;
  update({ skill });
  document.querySelectorAll('.skill-card').forEach((card) => {
    const active = card.dataset.skill === skill;
    card.setAttribute('aria-selected', String(active));
    card.tabIndex = active ? 0 : -1;
  });
  for (const name of Object.keys(panels)) $(`#panel-${name}`).classList.toggle('hidden', name !== skill);
  if (prev !== skill) panels[prev]?.onHide?.();
  panels[skill].onShow?.();
}

$('.skills').addEventListener('click', (e) => {
  const card = e.target.closest('.skill-card');
  if (card) showSkill(card.dataset.skill);
});
$('.skills').addEventListener('keydown', (e) => {
  const order = Object.keys(panels);
  const delta = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!delta) return;
  const next = order[(order.indexOf(state.skill) + delta + order.length) % order.length];
  showSkill(next);
  $(`.skill-card[data-skill="${next}"]`).focus();
});

// Lets the browser pick the right fonts (e.g. Japanese vs Chinese glyph shapes) and spellcheck language.
function tagTargetLanguage() {
  document.querySelectorAll('[data-target-lang]').forEach((el) => { el.lang = ctx.bcp47(); });
}

langSelect.addEventListener('change', () => {
  update({ language: langSelect.value });
  tagTargetLanguage();
  Object.values(panels).forEach((p) => p.onLanguage?.());
  fillVoices();
});

// ---------- Settings ----------
const dialog = $('#settings');
const nativeSelect = $('#set-native');
const voiceSelect = $('#set-voice');
nativeSelect.innerHTML = Object.entries(languages).map(([code, l]) => `<option value="${code}">${l.name}</option>`).join('');

function fillVoices() {
  $('#set-voice-lang').textContent = ctx.languageName();
  const voices = voicesFor(ctx.bcp47());
  voiceSelect.innerHTML = '<option value="">Automatic</option>'
    + voices.map((v) => `<option value="${v.voiceURI}">${v.name} (${v.lang})</option>`).join('');
  voiceSelect.value = voices.some((v) => v.voiceURI === state.voices[state.language]) ? state.voices[state.language] : '';
  $('#set-voice-hint').textContent = voices.length ? ''
    : `No ${ctx.languageName()} voice found. Install one in your operating system's speech settings, or try Chrome/Edge.`;
  panels.listening.onVoices?.();
}

$('#settings-btn').addEventListener('click', () => {
  nativeSelect.value = state.nativeLanguage;
  fillVoices();
  dialog.showModal();
});
nativeSelect.addEventListener('change', () => {
  update({ nativeLanguage: nativeSelect.value });
  panels.listening.onNative?.();
});
voiceSelect.addEventListener('change', () => {
  update({ voices: { ...state.voices, [state.language]: voiceSelect.value } });
  panels.listening.onVoices?.();
});
$('#set-reset').addEventListener('click', () => {
  if (confirm('Reset your XP, level, coins and hearts?')) {
    resetProgress();
    toast('Progress reset.', 'info');
  }
});
onVoicesReady(fillVoices);

// ---------- Banner ----------
const banner = $('#banner');
if (status.mock) {
  banner.innerHTML = '<strong>Demo mode:</strong> the tutor returns canned answers (server started with <code>MEOW_MOCK=1</code>).';
  banner.classList.remove('hidden');
} else if (!status.hasApiKey) {
  banner.innerHTML = '<strong>No Claude API key found.</strong> Corrections, stories and feedback need one: start the server with <code>ANTHROPIC_API_KEY=sk-ant-... npm start</code>.';
  banner.classList.remove('hidden');
}

// Keep polling the speech-model status while it downloads so the Speaking tab can explain delays.
async function pollAsr() {
  try {
    const s = await getJSON('/api/status');
    status.asr = s.asr;
    if (s.asr?.state === 'loading') setTimeout(pollAsr, 5000);
  } catch { /* server gone; ignore */ }
}
if (status.asr?.state === 'loading') setTimeout(pollAsr, 5000);

tagTargetLanguage();
Object.values(panels).forEach((p) => p.onLanguage?.());
renderHeader();
showSkill(state.skill);
