// Canned tutor used when MEOW_MOCK=1. It only knows a handful of typical
// Spanish mistakes; it exists so the UI can be explored without an API key.
const KNOWN = [
  { wrong: /\bir al\b/, fix: 'fui al', word: 'ir', corrected: 'fui', category: 'grammar', explanation: 'Use the preterite "fui" for a finished action in the past.' },
  { wrong: /\bmi amigos\b/, fix: 'mis amigos', word: 'mi', corrected: 'mis', category: 'grammar', explanation: 'The possessive agrees in number: "mis" before a plural noun.' },
  { wrong: /\bun helada\b/, fix: 'una helada', word: 'un', corrected: 'una', category: 'grammar', explanation: '"Helada" is feminine, so the article is "una".' },
  { wrong: /\bDonde\b/, fix: 'Dónde', word: 'Donde', corrected: 'Dónde', category: 'accent', explanation: 'Question words carry an accent: "dónde".' },
];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function segmentsFor(text) {
  const segments = [];
  let rest = text;
  while (rest) {
    let best = null;
    for (const k of KNOWN) {
      const m = k.wrong.exec(rest);
      if (m && (!best || m.index < best.index)) best = { index: m.index, k };
    }
    if (!best) {
      segments.push({ original: rest, corrected: rest, changed: false, category: 'none', explanation: '' });
      break;
    }
    const before = rest.slice(0, best.index);
    if (before) segments.push({ original: before, corrected: before, changed: false, category: 'none', explanation: '' });
    const { word, corrected, category, explanation } = best.k;
    segments.push({ original: word, corrected, changed: true, category, explanation });
    rest = rest.slice(best.index + word.length);
  }
  return segments;
}

export async function checkWriting({ text }) {
  await delay(700);
  const segments = segmentsFor(text);
  const mistakes = segments.filter((s) => s.changed).length;
  return {
    segments,
    corrected_text: segments.map((s) => s.corrected).join(''),
    score: Math.max(0, 100 - mistakes * 12),
    feedback: mistakes ? `Purr! Only ${mistakes} mistake${mistakes > 1 ? 's' : ''}, well done!` : 'Meow! Purr-fect text!',
  };
}

export async function generatePhrase() {
  await delay(400);
  const phrases = [
    { phrase: '¿Dónde está el baño?', translation: 'Where is the bathroom?', romanization: '' },
    { phrase: 'El perro corre por la carretera.', translation: 'The dog runs along the road.', romanization: '' },
    { phrase: 'Mañana voy a la montaña.', translation: 'Tomorrow I am going to the mountains.', romanization: '' },
  ];
  return phrases[Math.floor(Math.random() * phrases.length)];
}

export async function analyzeSpeech({ transcript, target }) {
  await delay(700);
  if (!transcript) {
    return { recognized: [], issues: [], sounds: [], corrected_text: target, score: 0, feedback: 'Mew? I heard nothing. Try again closer to the mic!' };
  }
  return {
    recognized: [
      { text: 'Donde', status: 'accent', expected: 'Dónde' },
      { text: ' está el ', status: 'ok', expected: '' },
      { text: 'vaño', status: 'pronunciation', expected: 'baño' },
    ],
    issues: [
      { type: 'accent', heard: 'Donde', expected: 'Dónde', explanation: 'Stress the first syllable: DÓN-de.' },
      { type: 'pronunciation', heard: 'vaño', expected: 'baño', explanation: 'Start "baño" with both lips closed for a soft b.' },
    ],
    sounds: [
      { sound: 'b', score: 35, tip: 'Close both lips briefly.' },
      { sound: 'ñ', score: 80, tip: 'Like "ny" in canyon.' },
      { sound: 'r', score: 60, tip: 'One quick tap of the tongue.' },
    ],
    corrected_text: '¿Dónde está el baño?',
    score: 62,
    feedback: 'Meow! Try a softer b once more!',
  };
}

export async function generateListening() {
  await delay(800);
  return {
    title: 'Un día en el parque',
    romanization: '',
    text: 'Ayer Tom fue a la escuela muy temprano. Después de las clases, caminó con su amiga Lucía hasta la plaza. Allí comieron un helado de fresa porque hacía mucho calor. Por la noche, Tom llamó a su abuela para contarle su día.',
    questions: [
      { type: 'choice', question: 'Where did Tom go in the morning?', options: ['To the park', 'To school', 'To the cinema'], answer: 'To school' },
      { type: 'choice', question: 'Who did he walk with?', options: ['His friend Lucía', 'His grandmother', 'His teacher'], answer: 'His friend Lucía' },
      { type: 'choice', question: 'Why did they eat ice cream?', options: ['It was a birthday', 'It was very hot', 'They were hungry'], answer: 'It was very hot' },
      { type: 'open', question: 'What did Tom do at night?', options: [], answer: 'He called his grandmother.' },
    ],
  };
}

export async function checkAnswers({ questions, answers }) {
  await delay(700);
  return {
    results: questions.map((q, i) => {
      const given = (answers[i] || '').toLowerCase();
      const correct = q.type === 'choice' ? answers[i] === q.answer : given.includes('grand') || given.includes('abuela');
      return { correct, correct_answer: q.answer, explanation: correct ? 'Exactly what the text says.' : `The text says: "${q.answer}".` };
    }),
    feedback: 'Tail up! Listen once more?',
  };
}

export async function checkTranslation({ translation }) {
  await delay(700);
  return {
    segments: [{ original: translation, corrected: translation, changed: false, category: 'none', explanation: '' }],
    missed_meaning: ['The ice cream was strawberry-flavoured.'],
    reference_translation: 'Yesterday Tom went to school very early. After class, he walked with his friend Lucía to the square. There they ate a strawberry ice cream because it was very hot. In the evening, Tom called his grandmother to tell her about his day.',
    score: 75,
    feedback: 'Purr! Most of the story made it across.',
  };
}
