import { postJSON } from './api.js';
import { icon } from './pixel.js';
import { state } from './state.js';
import { SentencePlayer, pickVoice, ttsSupported } from './tts.js';
import { $, busy, esc, mascot, moodFor, plural, renderMistakeList, renderSegments, rewardBadges, toast, toggleGroup } from './ui.js';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function initListening(ctx) {
  const root = $('#panel-listening');
  const titleEl = $('#l-title', root);
  const newBtn = $('#l-new', root);
  const playBtn = $('#l-play', root);
  const progress = $('#l-progress', root);
  const timeEl = $('#l-time', root);
  const showBtn = $('#l-show', root);
  const voiceEl = $('#l-voice', root);
  const transcript = $('#l-transcript', root);
  const textEl = $('#l-text', root);
  const romanEl = $('#l-roman', root);
  const form = $('#l-questions', root);
  const translateBox = $('#l-translate', root);
  const targetLang = $('#l-target-lang', root);
  const translation = $('#l-translation', root);
  const checkBtn = $('#l-check', root);
  const results = $('#l-results', root);
  const cat = mascot($('#l-cat', root), 'cream', { headphones: true });

  let story = null;
  let player = null;
  let mode = 'questions';
  let rate = 1;
  let loading = false;

  const idle = () => cat.say(story ? 'Press play and listen closely. You can replay it!' : 'Pick a level and I\'ll fetch a story!');

  function setPlayIcon(playing) {
    playBtn.innerHTML = icon(playing ? 'pause' : 'play', 6);
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  function updateTime(p) {
    progress.firstElementChild.style.width = `${p * 100}%`;
    timeEl.textContent = player ? `${fmt(p * player.duration)} / ~${fmt(player.duration)}` : '0:00 / 0:00';
  }

  function resetResults() {
    results.innerHTML = '<div class="result-box empty">Listen to the text, then answer or translate.</div>';
  }

  function updateVoice() {
    if (!ttsSupported) {
      voiceEl.textContent = 'This browser has no speech synthesis.';
      return;
    }
    const v = pickVoice(state.language, ctx.bcp47());
    voiceEl.textContent = v ? `Voice: ${v.name}` : `No ${ctx.languageName()} voice installed - audio may sound wrong.`;
  }

  async function loadStory() {
    if (loading) return;
    loading = true;
    player?.stop();
    player = null;
    story = null;
    busy(newBtn, true);
    playBtn.disabled = true;
    showBtn.disabled = true;
    checkBtn.disabled = true;
    transcript.classList.add('hidden');
    showBtn.textContent = 'Show text';
    titleEl.textContent = 'Writing a story...';
    form.innerHTML = '<div class="loading-card">The cat is writing a new story<span class="dots"></span></div>';
    resetResults();
    updateTime(0);
    cat.say('Scribble scribble... writing you a story!', 'think');
    try {
      story = await postJSON('/api/listening/text', {
        language: state.language, nativeLanguage: state.nativeLanguage, level: state.level,
      });
      titleEl.textContent = story.title;
      player = new SentencePlayer(story.text, state.language, ctx.bcp47(), {
        charsPerSecond: ctx.charsPerSecond(),
        onProgress: updateTime,
        onStateChange: (playing, error) => {
          setPlayIcon(playing);
          if (error) toast(`Speech synthesis failed (${error}).`);
        },
        onSentence: (i) => transcript.querySelectorAll('.sent').forEach((s, k) => s.classList.toggle('speaking', k === i)),
      });
      player.setRate(rate);
      textEl.innerHTML = player.sentences.map((s) => `<span class="sent">${esc(s)}</span>`).join('');
      romanEl.textContent = story.romanization;
      romanEl.classList.toggle('hidden', !story.romanization);
      renderQuestions();
      playBtn.disabled = !ttsSupported;
      showBtn.disabled = false;
      checkBtn.disabled = false;
      updateTime(0);
      idle();
    } catch (err) {
      titleEl.textContent = 'No text yet';
      form.innerHTML = '';
      toast(err.message);
      cat.say('Mew... I couldn\'t write a story. Press "New text" to retry.', 'sad');
    } finally {
      loading = false;
      busy(newBtn, false);
    }
  }

  function renderQuestions() {
    form.classList.remove('graded');
    form.innerHTML = story.questions.map((q, i) => `
      <fieldset class="question" data-index="${i}">
        <legend>${i + 1}. ${esc(q.question)}</legend>
        ${q.type === 'choice'
    ? q.options.map((o) => `<label class="option"><input type="radio" name="q${i}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join('')
    : `<input class="pixel-input" name="q${i}" maxlength="300" placeholder="Your answer...">`}
      </fieldset>`).join('');
  }

  function answers() {
    const data = new FormData(form);
    return story.questions.map((_, i) => String(data.get(`q${i}`) ?? '').trim());
  }

  async function check() {
    if (!story) return;
    let body;
    let url;
    if (mode === 'questions') {
      const given = answers();
      if (given.every((a) => !a)) return toast('Answer at least one question first.');
      url = '/api/listening/answers';
      body = { questions: story.questions, answers: given };
    } else {
      if (!translation.value.trim()) return toast('Write your translation first.');
      url = '/api/listening/translation';
      body = { targetLanguage: targetLang.value, translation: translation.value };
    }
    busy(checkBtn, true, 'CHECKING');
    cat.say('Checking with my sharpest ears...', 'think');
    try {
      const r = await postJSON(url, {
        language: state.language, nativeLanguage: state.nativeLanguage, level: state.level, text: story.text, ...body,
      });
      if (mode === 'questions') renderAnswerResults(r, body.answers); else renderTranslationResults(r);
      cat.say(r.feedback, moodFor(mode === 'questions' ? (100 * r.results.filter((x) => x.correct).length) / r.results.length : r.score));
    } catch (err) {
      toast(err.message);
      cat.say('Mew... something went wrong. Try again?', 'sad');
    } finally {
      busy(checkBtn, false);
    }
  }

  function renderAnswerResults(r, given) {
    const right = r.results.filter((x) => x.correct).length;
    const score = Math.round((100 * right) / r.results.length);
    results.innerHTML = `<ul class="issue-list">${r.results.map((x, i) => `
      <li class="issue ${x.correct ? 'correct' : 'wrong'}">
        ${i + 1}. ${x.correct ? 'Correct' : 'Wrong'}: ${esc(given[i] || '(no answer)')}
        ${x.correct ? '' : `<br>→ ${esc(x.correct_answer)}`}
        <span class="why">${esc(x.explanation)}</span>
      </li>`).join('')}</ul>${rewardBadges(score, { text: `${right}/${r.results.length} correct`, bad: right < r.results.length })}`;

    form.classList.add('graded');
    story.questions.forEach((q, i) => {
      if (q.type !== 'choice') return;
      form.querySelectorAll(`input[name="q${i}"]`).forEach((input) => {
        input.closest('.option').classList.toggle('right', input.value === q.answer);
      });
    });
  }

  function renderTranslationResults(r) {
    const mistakes = r.segments.filter((s) => s.changed).length;
    results.innerHTML = `
      <div class="col">
        <div class="result-box">${renderSegments(r.segments)}${rewardBadges(r.score, { text: `${r.score}% meaning · ${plural(mistakes, 'mistake')}`, bad: r.score < 80 })}</div>
        <ul class="issue-list">${renderMistakeList(r.segments)}</ul>
        ${r.missed_meaning.length ? `<span class="label">Missed meaning:</span><ul class="issue-list">${r.missed_meaning.map((m) => `<li class="issue wrong">${esc(m)}</li>`).join('')}</ul>` : ''}
        <span class="label">Reference translation:</span>
        <div class="reference">${esc(r.reference_translation)}</div>
      </div>`;
  }

  function fillTargetLanguages() {
    const prev = targetLang.value || state.nativeLanguage;
    targetLang.innerHTML = Object.entries(ctx.languages)
      .filter(([code]) => code !== state.language)
      .map(([code, l]) => `<option value="${code}">${l.name}</option>`).join('');
    targetLang.value = [...targetLang.options].some((o) => o.value === prev) ? prev
      : [...targetLang.options].some((o) => o.value === state.nativeLanguage) ? state.nativeLanguage
        : targetLang.options[0].value;
  }

  playBtn.addEventListener('click', () => {
    if (!player) return;
    if (player.playing) player.pause(); else player.play();
  });
  progress.addEventListener('click', (e) => {
    if (!player) return;
    const rect = progress.getBoundingClientRect();
    player.seek((e.clientX - rect.left) / rect.width);
  });
  showBtn.addEventListener('click', () => {
    const hidden = transcript.classList.toggle('hidden');
    showBtn.textContent = hidden ? 'Show text' : 'Hide text';
  });
  newBtn.addEventListener('click', loadStory);
  checkBtn.addEventListener('click', check);
  // Changing an answer after grading starts a fresh attempt.
  form.addEventListener('change', () => form.classList.remove('graded'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    check();
  });

  const setSpeed = toggleGroup($('#l-speed', root), (value) => {
    rate = Number(value);
    player?.setRate(rate);
    updateTime(player?.progress ?? 0);
  });
  toggleGroup($('#l-mode', root), (value) => {
    mode = value;
    form.classList.toggle('hidden', mode !== 'questions');
    translateBox.classList.toggle('hidden', mode !== 'translate');
    $('.panel-head h2', root).textContent = mode === 'questions' ? 'Listen and answer' : 'Listen and translate';
  })('questions');
  setSpeed('1');
  setPlayIcon(false);
  fillTargetLanguages();
  updateVoice();
  idle();

  return {
    onShow() {
      if (!story && !loading) loadStory();
    },
    onHide() {
      player?.pause();
    },
    onLanguage() {
      fillTargetLanguages();
      updateVoice();
      if (ctx.activeSkill() === 'listening') loadStory(); else { player?.stop(); story = null; player = null; }
    },
    onLevel() {
      if (ctx.activeSkill() === 'listening') loadStory(); else story = null;
    },
    onNative: fillTargetLanguages,
    onVoices: updateVoice,
  };
}
