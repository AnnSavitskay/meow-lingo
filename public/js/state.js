// Settings and progress, persisted in localStorage.
const KEY = 'meow-lingo:v1';
const MAX_HEARTS = 3;
const HEART_REFILL_MS = 10 * 60 * 1000;

const defaults = {
  language: 'es',
  nativeLanguage: 'en',
  level: 'medium',
  skill: 'writing',
  speechRate: 1,
  voices: {}, // language code -> voiceURI
  xp: 0,
  playerLevel: 1,
  coins: 0,
  hearts: MAX_HEARTS,
  heartsAt: Date.now(),
};

function load() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...defaults };
  }
}

export const state = load();
const listeners = new Set();

export function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
}

export function update(patch) {
  Object.assign(state, patch);
  save();
}

export function onChange(fn) {
  listeners.add(fn);
}

export const xpForNextLevel = (lvl) => 100 + (lvl - 1) * 25;

// Hearts come back slowly over time; they are a nudge, never a lock.
export function refillHearts() {
  if (state.hearts >= MAX_HEARTS) {
    state.heartsAt = Date.now();
    return;
  }
  const gained = Math.floor((Date.now() - state.heartsAt) / HEART_REFILL_MS);
  if (gained > 0) {
    state.hearts = Math.min(MAX_HEARTS, state.hearts + gained);
    state.heartsAt += gained * HEART_REFILL_MS;
    save();
  }
}

// Turns a 0-100 score into rewards and applies them.
export function award(score) {
  refillHearts();
  const xp = 5 + Math.round((score / 100) * 25);
  const coins = Math.max(1, Math.round(xp / 3));
  let hearts = 0;
  if (score < 40 && state.hearts > 0) hearts = -1;
  if (score >= 90 && state.hearts < MAX_HEARTS) hearts = 1;

  state.xp += xp;
  state.coins += coins;
  state.hearts += hearts;
  if (hearts < 0 && state.hearts === MAX_HEARTS - 1) state.heartsAt = Date.now();
  let leveledUp = false;
  while (state.xp >= xpForNextLevel(state.playerLevel)) {
    state.xp -= xpForNextLevel(state.playerLevel);
    state.playerLevel += 1;
    leveledUp = true;
  }
  save();
  return { xp, coins, hearts, leveledUp };
}

export function resetProgress() {
  Object.assign(state, { xp: 0, playerLevel: 1, coins: 0, hearts: MAX_HEARTS, heartsAt: Date.now() });
  save();
}

export { MAX_HEARTS };
