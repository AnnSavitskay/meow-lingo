import { z } from 'zod';

// Structured outputs carry enums as descriptions only, so accept any string
// here; tutor.js maps unknown values to the first (default) option.
export const ENUMS = {
  category: ['none', 'grammar', 'spelling', 'accent', 'vocabulary', 'word_order', 'punctuation', 'missing_word', 'extra_word'],
  status: ['ok', 'pronunciation', 'tone', 'grammar', 'accent', 'extra'],
  issueType: ['pronunciation', 'tone', 'grammar', 'accent', 'missing_word', 'extra_word'],
  questionType: ['choice', 'open'],
};
const oneOf = (values) => z.string().describe(`One of: ${values.join(', ')}`);

// A run of the learner's text. Unchanged runs have changed=false and an empty
// explanation; concatenating every `original` reproduces the submitted text.
const Segment = z.object({
  original: z.string(),
  corrected: z.string(),
  changed: z.boolean(),
  category: oneOf(ENUMS.category),
  explanation: z.string(),
});

export const WritingResult = z.object({
  segments: z.array(Segment),
  corrected_text: z.string(),
  score: z.number(),
  feedback: z.string(),
});

export const SpeakingResult = z.object({
  recognized: z.array(z.object({
    text: z.string(),
    status: oneOf(ENUMS.status),
    expected: z.string(),
  })),
  issues: z.array(z.object({
    type: oneOf(ENUMS.issueType),
    heard: z.string(),
    expected: z.string(),
    explanation: z.string(),
  })),
  sounds: z.array(z.object({
    sound: z.string(),
    score: z.number(),
    tip: z.string(),
  })),
  corrected_text: z.string(),
  score: z.number(),
  feedback: z.string(),
});

export const Phrase = z.object({
  phrase: z.string(),
  translation: z.string(),
  romanization: z.string(),
});

export const ListeningText = z.object({
  title: z.string(),
  text: z.string(),
  romanization: z.string(),
  questions: z.array(z.object({
    type: oneOf(ENUMS.questionType),
    question: z.string(),
    options: z.array(z.string()),
    answer: z.string(),
  })),
});

export const QuestionsResult = z.object({
  results: z.array(z.object({
    correct: z.boolean(),
    correct_answer: z.string(),
    explanation: z.string(),
  })),
  feedback: z.string(),
});

export const TranslationResult = z.object({
  segments: z.array(Segment),
  missed_meaning: z.array(z.string()),
  reference_translation: z.string(),
  score: z.number(),
  feedback: z.string(),
});
