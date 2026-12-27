import { postJSON } from './api.js';
import { WRITING_TOPICS, pickRandom } from './content.js';
import { state } from './state.js';
import { $, busy, mascot, moodFor, plural, renderMistakeList, renderSegments, rewardBadges, toast } from './ui.js';

const PLACEHOLDERS = {
  es: 'Escribe aquí...', fr: 'Écris ici...', de: 'Schreib hier...', it: 'Scrivi qui...', pt: 'Escreve aqui...', en: 'Write here...',
  nl: 'Schrijf hier...', pl: 'Pisz tutaj...', tr: 'Buraya yaz...', ru: 'Пиши здесь...', uk: 'Пиши тут...',
  zh: '在这里写...', ja: 'ここに書いてね...', ko: '여기에 써 보세요...',
};

export function initWriting(ctx) {
  const root = $('#panel-writing');
  const topicEl = $('#w-topic', root);
  const text = $('#w-text', root);
  const count = $('#w-count', root);
  const checkBtn = $('#w-check', root);
  const result = $('#w-result', root);
  const list = $('#w-mistakes', root);
  const copyBtn = $('#w-copy', root);
  const cat = mascot($('#w-cat', root), 'orange');
  let topic = '';
  let corrected = '';

  const newTopic = () => {
    topic = pickRandom(WRITING_TOPICS[state.level], topic);
    topicEl.textContent = topic;
  };

  const idle = () => cat.say(`Meow! Write a few sentences in ${ctx.languageName()} and I'll check them.`);

  const syncCount = () => {
    count.textContent = text.value.length;
    checkBtn.disabled = !text.value.trim();
  };

  async function check() {
    const value = text.value;
    if (!value.trim() || checkBtn.disabled) return;
    busy(checkBtn, true, 'CHECKING');
    cat.say('Hmm... sniffing out mistakes...', 'think');
    try {
      const r = await postJSON('/api/writing/check', {
        language: state.language, nativeLanguage: state.nativeLanguage, level: state.level, topic, text: value,
      });
      const mistakes = r.segments.filter((s) => s.changed).length;
      result.classList.remove('empty');
      result.innerHTML = renderSegments(r.segments)
        + rewardBadges(r.score, { text: mistakes ? plural(mistakes, 'mistake') : 'No mistakes!', bad: mistakes > 0 });
      list.innerHTML = renderMistakeList(r.segments);
      corrected = r.corrected_text;
      copyBtn.classList.toggle('hidden', !mistakes);
      cat.say(r.feedback, moodFor(r.score));
    } catch (err) {
      toast(err.message);
      cat.say('Mew... something went wrong. Try again?', 'sad');
    } finally {
      busy(checkBtn, false);
      syncCount();
    }
  }

  $('#w-new-topic', root).addEventListener('click', newTopic);
  text.addEventListener('input', syncCount);
  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      check();
    }
  });
  checkBtn.addEventListener('click', check);
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(corrected);
      toast('Corrected text copied.', 'info');
    } catch {
      text.value = corrected;
      syncCount();
    }
  });

  newTopic();
  syncCount();
  idle();

  return {
    onLanguage() {
      text.placeholder = PLACEHOLDERS[state.language] ?? '';
      idle();
    },
    onLevel: newTopic,
    focus: () => text.focus(),
  };
}
