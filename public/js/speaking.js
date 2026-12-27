import { postAudio, postJSON } from './api.js';
import { STARTER_PHRASES, WRITING_TOPICS, pickRandom } from './content.js';
import { icon } from './pixel.js';
import { Recorder, blobToSamples, recordingSupported } from './recorder.js';
import { state } from './state.js';
import { speakOnce, ttsSupported } from './tts.js';
import { $, busy, esc, mascot, moodFor, plural, rewardBadges, toast, toggleGroup } from './ui.js';

const BARS = 13;
const ISSUE_LABEL = { pronunciation: 'pronunciation', tone: 'tone', grammar: 'grammar', accent: 'stress', missing_word: 'missing', extra_word: 'extra' };

export function initSpeaking(ctx) {
  const root = $('#panel-speaking');
  const targetEl = $('#s-target', root);
  const targetInput = $('#s-target-input', root);
  const targetLabel = $('#s-target-label', root);
  const listenBtn = $('#s-listen', root);
  const newBtn = $('#s-new', root);
  const editBtn = $('#s-edit', root);
  const speakBtn = $('#s-speak', root);
  const wave = $('#s-wave', root);
  const status = $('#s-status', root);
  const playbackBtn = $('#s-playback', root);
  const recognized = $('#s-recognized', root);
  const issues = $('#s-issues', root);
  const soundsWrap = $('#s-sounds-wrap', root);
  const sounds = $('#s-sounds', root);
  const badges = $('#s-badges', root);
  const cat = mascot($('#s-cat', root), 'grey');

  let mode = 'phrase';
  let target = { text: '', translation: '', romanization: '' };
  let recorder = null;
  let lastBlob = null;
  let working = false;
  const recent = [];

  wave.innerHTML = '<span></span>'.repeat(BARS);
  const bars = [...wave.children];
  const resetWave = () => bars.forEach((b) => { b.style.height = '8px'; });

  function showTarget() {
    targetEl.innerHTML = `<span${mode === 'phrase' ? ` lang="${ctx.bcp47()}"` : ''}>${esc(target.text)}</span>`
      + (target.romanization ? `<span class="translation romanization">${esc(target.romanization)}</span>` : '')
      + (target.translation ? `<span class="translation">${esc(target.translation)}</span>` : '');
  }

  function starterPhrase() {
    const list = STARTER_PHRASES[state.language]?.[state.level] ?? [];
    const [text, translation, romanization = ''] = pickRandom(list, list.find(([p]) => p === target.text)) ?? ['', ''];
    // Built-in translations are English; only show them to English speakers.
    target = { text, romanization, translation: state.nativeLanguage === 'en' && translation !== text ? translation : '' };
    showTarget();
  }

  function freeTopic() {
    target = { text: pickRandom(WRITING_TOPICS[state.level], target.text), translation: '', romanization: '' };
    showTarget();
  }

  async function newTarget() {
    if (mode === 'free') return freeTopic();
    busy(newBtn, true);
    try {
      const p = await postJSON('/api/speaking/phrase', {
        language: state.language, nativeLanguage: state.nativeLanguage, level: state.level, avoid: recent,
      });
      target = { text: p.phrase, translation: p.translation, romanization: p.romanization };
      recent.push(p.phrase);
      if (recent.length > 10) recent.shift();
      showTarget();
    } catch (err) {
      toast(`${err.message} Using a built-in phrase instead.`);
      starterPhrase();
    } finally {
      busy(newBtn, false);
    }
  }

  function setMode(value) {
    mode = value;
    stopEditing();
    targetLabel.textContent = mode === 'phrase' ? 'Say the phrase:' : 'Talk about:';
    listenBtn.classList.toggle('hidden', mode === 'free');
    editBtn.lastChild.textContent = mode === 'phrase' ? 'Own' : 'Own topic';
    if (mode === 'phrase') starterPhrase(); else freeTopic();
    idle();
  }

  function startEditing() {
    targetInput.value = target.text;
    targetEl.classList.add('hidden');
    targetInput.classList.remove('hidden');
    targetInput.focus();
    targetInput.select();
  }

  function stopEditing(commit = false) {
    if (targetInput.classList.contains('hidden')) return;
    if (commit && targetInput.value.trim() && targetInput.value.trim() !== target.text) {
      target = { text: targetInput.value.trim(), translation: '', romanization: '' };
    }
    targetInput.classList.add('hidden');
    targetEl.classList.remove('hidden');
    showTarget();
  }

  const idle = () => cat.say(mode === 'phrase'
    ? 'Press SPEAK, say the phrase, then press STOP!'
    : 'Press SPEAK and talk for a bit - I\'ll check your grammar too!');

  function setSpeakButton(recording, seconds = 0) {
    speakBtn.classList.toggle('recording', recording);
    speakBtn.firstChild.innerHTML = icon(recording ? 'stop' : 'mic', 4, '#ffffff');
    $('.txt', speakBtn).textContent = recording ? `STOP  0:${String(Math.floor(seconds)).padStart(2, '0')}` : 'SPEAK';
  }

  async function startRecording() {
    stopEditing(true);
    if (!target.text) {
      toast('Pick a phrase or topic first.');
      return;
    }
    const history = new Array(BARS).fill(0);
    let lastBarAt = 0;
    recorder = new Recorder({
      maxSeconds: mode === 'phrase' ? 20 : 45,
      onAutoStop: () => stopRecording(),
      onLevels(loudness, seconds) {
        // Scrolling loudness history, one bar per ~80 ms.
        if (seconds - lastBarAt >= 0.08) {
          lastBarAt = seconds;
          history.push(loudness);
          history.shift();
          bars.forEach((b, i) => { b.style.height = `${8 + Math.round(history[i] * 11) * 8}px`; });
        }
        setSpeakButton(true, seconds);
      },
    });
    try {
      await recorder.start();
    } catch (err) {
      recorder = null;
      const denied = err.name === 'NotAllowedError' || err.name === 'SecurityError';
      toast(denied ? 'Microphone access was blocked. Allow it in your browser and try again.' : `Could not start the microphone: ${err.message}`);
      cat.say('Mew? I can\'t hear you - is the microphone allowed?', 'sad');
      return;
    }
    setSpeakButton(true);
    cat.say('I\'m all ears...', 'think');
    status.textContent = 'Recording... press STOP when you are done.';
  }

  async function stopRecording() {
    if (!recorder || working) return;
    working = true;
    const rec = recorder;
    recorder = null;
    setSpeakButton(false);
    speakBtn.disabled = true;
    resetWave();
    try {
      lastBlob = await rec.stop();
      playbackBtn.disabled = false;
      status.textContent = ctx.status.asr?.state === 'loading'
        ? 'Transcribing... (the speech model is still loading - the first time can take a few minutes)'
        : 'Transcribing...';
      cat.say('Let me listen to that again...', 'think');
      const samples = await blobToSamples(lastBlob);
      const { text } = await postAudio(`/api/speaking/transcribe?language=${state.language}`, samples);
      if (!text) {
        status.textContent = '';
        recognized.className = 'result-box empty';
        recognized.textContent = 'Nothing was recognized.';
        issues.innerHTML = '';
        soundsWrap.classList.add('hidden');
        badges.innerHTML = '';
        cat.say('Mew? I heard only silence. Try again closer to the mic!', 'sad');
        return;
      }
      recognized.className = 'result-box';
      recognized.textContent = text;
      status.textContent = 'Analyzing grammar and pronunciation...';
      cat.say('Hmm... analyzing every sound...', 'think');
      const r = await postJSON('/api/speaking/analyze', {
        language: state.language, nativeLanguage: state.nativeLanguage, level: state.level,
        mode, target: target.text, transcript: text,
      });
      render(r, text);
      status.textContent = '';
    } catch (err) {
      status.textContent = '';
      toast(err.message);
      cat.say('Mew... something went wrong. Try again?', 'sad');
    } finally {
      working = false;
      speakBtn.disabled = false;
    }
  }

  function render(r, transcript) {
    recognized.className = 'result-box';
    recognized.innerHTML = r.recognized.length
      ? r.recognized.map((run) => (run.status === 'ok'
        ? esc(run.text)
        : `<span class="err-mark ${run.status === 'pronunciation' || run.status === 'tone' ? 'pron' : ''}" title="${esc(run.expected ? `Expected: ${run.expected}` : run.status)}">${esc(run.text)}</span>`)).join('')
      : esc(transcript);

    issues.innerHTML = r.issues.map((i) => `
      <li class="issue ${i.type === 'pronunciation' || i.type === 'tone' ? 'pronunciation' : ''}">
        ${i.heard ? esc(i.heard) : '<em>(nothing)</em>'} → ${i.expected ? esc(i.expected) : '<em>(remove)</em>'}
        <span class="tag">${ISSUE_LABEL[i.type] ?? i.type}</span>
        <span class="why">${esc(i.explanation)}</span>
      </li>`).join('');

    soundsWrap.classList.toggle('hidden', !r.sounds.length);
    sounds.innerHTML = r.sounds.map((s) => {
      const color = s.score >= 75 ? 'var(--green)' : s.score >= 45 ? 'var(--yellow)' : 'var(--red)';
      return `<span class="sound">${esc(s.sound)}</span>
        <div class="meter" role="meter" aria-valuenow="${s.score}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(s.sound)}"><div style="width:${s.score}%;background:${color}"></div></div>
        <span class="pct">${s.score}%</span>
        <span class="tip">${esc(s.tip)}</span>`;
    }).join('');

    const n = r.issues.length;
    badges.innerHTML = rewardBadges(r.score, { text: n ? plural(n, 'issue') : 'Spot on!', bad: n > 0 })
      .replace('<div class="badges">', `<div class="badges"><span class="badge">Score ${r.score}</span>`);
    cat.say(r.feedback, moodFor(r.score));
  }

  speakBtn.addEventListener('click', () => (recorder ? stopRecording() : startRecording()));
  newBtn.addEventListener('click', newTarget);
  editBtn.addEventListener('click', startEditing);
  targetInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') stopEditing(true);
    if (e.key === 'Escape') stopEditing(false);
  });
  targetInput.addEventListener('blur', () => stopEditing(true));
  listenBtn.addEventListener('click', () => {
    stopEditing(true);
    speakOnce(target.text, state.language, ctx.bcp47(), 0.9);
  });
  playbackBtn.addEventListener('click', () => {
    if (!lastBlob) return;
    const audio = new Audio(URL.createObjectURL(lastBlob));
    audio.onended = () => URL.revokeObjectURL(audio.src);
    audio.play();
  });

  if (!recordingSupported) {
    speakBtn.disabled = true;
    status.textContent = 'This browser cannot record audio. Try a recent Chrome, Edge or Firefox over http://localhost.';
  }
  if (!ttsSupported) listenBtn.disabled = true;

  const setModeUI = toggleGroup($('#s-mode', root), setMode);
  setModeUI('phrase');
  resetWave();
  setSpeakButton(false);

  return {
    onLanguage() {
      recent.length = 0;
      if (mode === 'phrase') starterPhrase();
      idle();
    },
    onLevel() {
      if (mode === 'phrase') starterPhrase(); else freeTopic();
    },
  };
}
