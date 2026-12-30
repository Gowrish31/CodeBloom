// The shape of generated content: what Gemini is asked for, and the checks
// applied to anything that comes back (or is sent to the PDF endpoint).

const string = { type: 'STRING' };
const strings = { type: 'ARRAY', items: string };
const object = (properties, optional = []) => ({
  type: 'OBJECT',
  properties,
  required: Object.keys(properties).filter((key) => !optional.includes(key)),
  propertyOrdering: Object.keys(properties)
});
const listOf = (properties, optional) => ({ type: 'ARRAY', items: object(properties, optional) });
const code = object({ language: string, source: string, caption: string });

const guideSchema = object({
  isLearnable: { type: 'BOOLEAN' },
  interpretedTopic: string,
  title: string,
  overview: string,
  objectives: strings,
  sections: listOf({ heading: string, paragraphs: strings, points: strings, code, keyIdea: string }, ['points', 'code']),
  terminology: listOf({ term: string, definition: string }),
  mistakes: listOf({ mistake: string, fix: string }),
  applications: strings,
  practice: listOf({ task: string, hint: string })
});

const revisionSchema = object({
  interpretedTopic: string,
  summary: string,
  essentials: strings,
  cheatSheet: listOf({ label: string, detail: string }),
  code,
  checklist: strings,
  bonusTip: string
}, ['code']);

const quizSchema = object({
  interpretedTopic: string,
  questions: listOf({
    concept: string,
    question: string,
    code,
    correctOption: string,
    wrongOptions: strings,
    explanation: string
  }, ['code'])
});

// --- Checks ---

const QUESTION_COUNT = 5;

const clean = (value, max = 4000) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const need = (condition, problem) => {
  if (!condition) throw new Error(`invalid content: ${problem}`);
};

const cleanList = (value, max = 12) =>
  (Array.isArray(value) ? value : []).map((item) => clean(item)).filter(Boolean).slice(0, max);

const cleanObjects = (value, keys, max = 12) =>
  (Array.isArray(value) ? value : [])
    .map((item) => Object.fromEntries(keys.map((key) => [key, clean(item?.[key])])))
    .filter((item) => keys.every((key) => item[key]))
    .slice(0, max);

function cleanCode(value) {
  // Keep indentation: only blank lines around the snippet are removed.
  const source = typeof value?.source === 'string' ? value.source.replace(/^(\s*\n)+|\s+$/g, '').slice(0, 6000) : '';
  if (!source) return null;
  return { language: clean(value.language, 30).toLowerCase(), source, caption: clean(value.caption, 300) };
}

function cleanGuide(raw) {
  const sections = (Array.isArray(raw?.sections) ? raw.sections : [])
    .map((section) => ({
      heading: clean(section?.heading, 200),
      paragraphs: cleanList(section?.paragraphs, 8),
      points: cleanList(section?.points, 10),
      code: cleanCode(section?.code),
      keyIdea: clean(section?.keyIdea, 600)
    }))
    .filter((section) => section.heading && (section.paragraphs.length > 0 || section.points.length > 0 || section.code))
    .slice(0, 10);

  const guide = {
    title: clean(raw?.title, 200),
    overview: clean(raw?.overview),
    objectives: cleanList(raw?.objectives, 8),
    sections,
    terminology: cleanObjects(raw?.terminology, ['term', 'definition']),
    mistakes: cleanObjects(raw?.mistakes, ['mistake', 'fix']),
    applications: cleanList(raw?.applications, 8),
    practice: cleanObjects(raw?.practice, ['task', 'hint'], 5)
  };
  need(guide.title, 'guide has no title');
  need(guide.overview, 'guide has no overview');
  need(sections.length >= 2, 'guide has too few sections');
  return guide;
}

function cleanRevision(raw) {
  const revision = {
    summary: clean(raw?.summary),
    essentials: cleanList(raw?.essentials),
    cheatSheet: cleanObjects(raw?.cheatSheet, ['label', 'detail']),
    code: cleanCode(raw?.code),
    checklist: cleanList(raw?.checklist),
    bonusTip: clean(raw?.bonusTip, 600)
  };
  need(revision.summary, 'revision has no summary');
  need(revision.essentials.length >= 2, 'revision has too few essentials');
  return revision;
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function cleanQuiz(raw) {
  const questions = (Array.isArray(raw?.questions) ? raw.questions : [])
    .map((item) => {
      const correct = clean(item?.correctOption, 500);
      const wrong = cleanList(item?.wrongOptions, 3);
      const distinct = new Set([correct, ...wrong].map((option) => option.toLowerCase()));
      if (!correct || distinct.size !== 4) return null;

      // Shuffled here because models tend to favour one answer position.
      const options = shuffle([correct, ...wrong]);
      return {
        concept: clean(item.concept, 120),
        question: clean(item.question, 1000),
        code: cleanCode(item.code),
        options,
        correctAnswer: options.indexOf(correct),
        explanation: clean(item.explanation, 1500)
      };
    })
    .filter((item) => item && item.question && item.explanation)
    .slice(0, QUESTION_COUNT);

  need(questions.length === QUESTION_COUNT, `quiz has ${questions.length} usable questions`);
  return { questions };
}

// --- Relevance ---

const IGNORED_WORDS = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'how', 'what', 'why', 'basics', 'introduction', 'intro', 'advanced', 'beginner', 'fundamentals', 'concepts', 'learn', 'using', 'programming']);

const stems = (value) =>
  value.toLowerCase().split(/[^a-z0-9+#]+/)
    .filter((word) => word.length > 1 && !IGNORED_WORDS.has(word))
    .map((word) => word.slice(0, 5));

// Rejects content that never mentions most of the requested topic. The topic as
// Gemini understood it also counts, so misspelled topics still work.
function assertRelevant(topic, interpretedTopic, content) {
  const body = JSON.stringify(content).toLowerCase();
  const covers = (phrase) => {
    const words = stems(phrase);
    return words.length === 0 || words.filter((word) => body.includes(word)).length / words.length >= 0.5;
  };
  need(covers(topic) || covers(clean(interpretedTopic, 200) || topic), `content does not cover "${topic}"`);
}

module.exports = {
  guideSchema, revisionSchema, quizSchema,
  cleanGuide, cleanRevision, cleanQuiz,
  assertRelevant
};
