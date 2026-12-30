// answers: one option index per question, or null where not answered yet.

export const countCorrect = (questions, answers) =>
  questions.filter((question, i) => answers[i] === question.correctAnswer).length;

export const marks = (questions, answers) =>
  questions.map((question, i) => answers[i] === question.correctAnswer);

// The ideas behind the wrong answers, without repeats.
export const conceptsToRevisit = (questions, answers) => [
  ...new Set(questions.filter((q, i) => answers[i] !== q.correctAnswer).map((q) => q.concept).filter(Boolean))
];

export const bestAttempt = (attempts = []) =>
  attempts.reduce((best, attempt) => (!best || attempt.score > best.score ? attempt : best), null);
