import { cat } from './pixel.js';
import { award, state, update } from './state.js';

export const $ = (sel, root = document) => root.querySelector(sel);

export function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

let toastTimer;
export function toast(message, kind = 'error') {
  const el = $('#toast');
  el.textContent = message;
  el.className = `toast ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), kind === 'error' ? 7000 : 3500);
}

// The cat + speech bubble at the bottom of each results column.
export function mascot(root, coat, { headphones = false } = {}) {
  const catEl = $('.cat', root);
  const bubble = $('.bubble', root);
  return {
    say(text, mood = 'idle') {
      catEl.innerHTML = cat(coat, mood, 9, headphones);
      catEl.classList.toggle('busy', mood === 'think');
      bubble.textContent = text;
    },
  };
}

export const moodFor = (score) => (score >= 80 ? 'happy' : score >= 45 ? 'idle' : 'sad');

// Renders corrected text: removed parts struck through in red, fixes in green.
export function renderSegments(segments) {
  let n = 0;
  return segments.map((s) => {
    if (!s.changed) return esc(s.original);
    n += 1;
    const title = esc(s.explanation);
    const del = s.original ? `<span class="del" title="${title}">${esc(s.original)}</span>` : '';
    const ins = s.corrected ? `<span class="ins" title="${title}">${esc(s.corrected)}</span>` : '';
    const sep = del && ins ? ' ' : '';
    return `${del}${sep}${ins}<span class="num">${n}</span>`;
  }).join('');
}

const CATEGORY_LABEL = {
  grammar: 'grammar', spelling: 'spelling', accent: 'accent', vocabulary: 'word choice',
  word_order: 'word order', punctuation: 'punctuation', missing_word: 'missing', extra_word: 'extra',
};

export function renderMistakeList(segments) {
  return segments.filter((s) => s.changed).map((s, i) => `
    <li class="issue ${['accent', 'spelling', 'punctuation'].includes(s.category) ? 'alt' : ''}">
      ${i + 1}. ${s.original ? `<span class="del">${esc(s.original.trim())}</span>` : '<em>(add)</em>'}
      → <span class="ins">${s.corrected ? esc(s.corrected.trim()) : '<em>(remove)</em>'}</span>
      <span class="tag">${CATEGORY_LABEL[s.category] ?? s.category}</span>
      <span class="why">${esc(s.explanation)}</span>
    </li>`).join('');
}

// Applies rewards for a finished exercise and returns badge HTML.
export function rewardBadges(score, mistakeLabel) {
  const r = award(score);
  const badges = [];
  if (mistakeLabel) badges.push(`<span class="badge ${mistakeLabel.bad ? 'bad' : 'good'}">${esc(mistakeLabel.text)}</span>`);
  badges.push(`<span class="badge xp">+${r.xp} XP</span>`);
  badges.push(`<span class="badge coin">+${r.coins} coins</span>`);
  if (r.leveledUp) {
    badges.push(`<span class="badge good">Level up! Lv. ${state.playerLevel}</span>`);
    toast(`Level up! You reached Lv. ${state.playerLevel}`, 'info');
  }
  return `<div class="badges">${badges.join('')}</div>`;
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Easy / Medium / Hard switch shared by all panels.
export function levelPicker(container, onPick) {
  container.classList.add('seg', 'levels');
  container.setAttribute('role', 'group');
  container.setAttribute('aria-label', 'Difficulty');
  container.innerHTML = ['easy', 'medium', 'hard']
    .map((l) => `<button type="button" data-level="${l}">${l[0].toUpperCase()}${l.slice(1)}</button>`).join('');
  const sync = () => container.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.level === state.level)));
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-level]');
    if (!btn || btn.dataset.level === state.level) return;
    update({ level: btn.dataset.level });
    onPick?.(btn.dataset.level);
  });
  sync();
  return sync;
}

// Two-option toggle (e.g. Questions / Translate); returns a setter.
export function toggleGroup(container, onChange) {
  const buttons = [...container.querySelectorAll('button')];
  const set = (value) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === value)));
    onChange(value);
  };
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-value]');
    if (btn) set(btn.dataset.value);
  });
  return set;
}

export function busy(button, isBusy, busyText) {
  if (isBusy) {
    button.dataset.label ??= button.innerHTML;
    button.disabled = true;
    if (busyText) button.innerHTML = `${esc(busyText)}<span class="dots"></span>`;
  } else {
    button.disabled = false;
    if (button.dataset.label) button.innerHTML = button.dataset.label;
    delete button.dataset.label;
  }
}
