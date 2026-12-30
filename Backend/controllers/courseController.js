const Course = require('../models/CourseModel');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const { isConnected } = require('../config/db');
const { text, readTopic, assertObjectId } = require('../utils/validate');
const { cleanGuide, cleanRevision } = require('../services/courseSchema');
const generator = require('../services/courseGenerator');
const { searchVideos } = require('../services/youtubeService');
const { createPdf, pdfFilename } = require('../services/pdfService');

const MAX_ATTEMPTS_KEPT = 20;

// Stops paying for generation when the learner cancels or closes the page.
function abortWhenClosed(res) {
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller.signal;
}

const toClient = (course) => ({
  id: course._id ? String(course._id) : null,
  topic: course.topic,
  difficulty: course.difficulty,
  title: course.title,
  guide: course.guide,
  revision: course.revision,
  quiz: course.quiz,
  videos: course.videos,
  attempts: course.attempts || [],
  createdAt: course.createdAt || new Date()
});

async function findOwnCourse(req) {
  assertObjectId(req.params.id);
  const course = await Course.findOne({ _id: req.params.id, user: req.user._id });
  if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'This course could not be found.');
  return course;
}

const health = (req, res) =>
  res.json({
    status: 'OK',
    message: 'CodeBloom Course & AI API running',
    hasGeminiKey: Boolean(env.gemini.apiKey),
    hasYouTubeKey: Boolean(env.youtube.apiKey),
    database: isConnected() ? 'connected' : 'disconnected'
  });

async function generateCourse(req, res) {
  const { topic, difficulty } = readTopic(req.body);
  const closed = abortWhenClosed(res);
  const guideFailed = new AbortController();
  const signal = AbortSignal.any([closed, guideFailed.signal]);

  // There is no course without a guide, so if it fails the other parts stop too.
  const guideRequest = generator.generateGuide(topic, difficulty, closed);
  guideRequest.catch(() => guideFailed.abort());

  const [guide, revision, quiz, videos] = await Promise.allSettled([
    guideRequest,
    generator.generateRevision(topic, difficulty, signal),
    generator.generateQuiz(topic, difficulty, signal),
    searchVideos(topic, signal)
  ]);
  if (closed.aborted) return;
  if (guide.status === 'rejected') throw guide.reason;

  // A missing quiz or revision sheet is returned as null, and the learner can
  // request that part again.

  const course = {
    topic,
    difficulty,
    title: guide.value.title,
    guide: guide.value,
    revision: revision.value || null,
    quiz: quiz.value || null,
    videos: videos.value
  };

  let saved = null;
  let saveFailed = req.saveUnavailable;
  if (req.user) {
    try {
      saved = await Course.create({ ...course, user: req.user._id });
    } catch (err) {
      console.error(`[courses] Could not save: ${err.message}`);
      saveFailed = true;
    }
  }
  res.json({ course: toClient(saved || course), saveFailed: Boolean(saveFailed) });
}

// Regenerates one missing part, and updates the saved course when there is one.
const generatePart = (part, generate) => async (req, res) => {
  const { topic, difficulty } = readTopic(req.body);
  const saved = req.user && req.body.courseId
    ? await findOwnCourse({ user: req.user, params: { id: req.body.courseId } })
    : null;
  const signal = abortWhenClosed(res);
  const content = await generate(topic, difficulty, signal);
  if (saved) {
    const update = part === 'quiz' ? { quiz: content, attempts: [] } : { [part]: content };
    await Course.updateOne({ _id: saved._id }, update);
  }
  res.json({ [part]: content });
};

async function downloadPdf(req, res) {
  const { topic, difficulty } = readTopic(req.body);
  const type = req.body.type;
  if (type !== 'guide' && type !== 'revision') {
    throw new AppError(400, 'INVALID_PDF_TYPE', 'The document type must be "guide" or "revision".');
  }
  let content;
  try {
    content = type === 'guide' ? cleanGuide(req.body.content) : cleanRevision(req.body.content);
  } catch {
    throw new AppError(400, 'INVALID_PDF_CONTENT', 'This document has no content to export.');
  }
  const title = text(req.body.title).slice(0, 200) || topic;
  const pdf = await createPdf({ type, topic, difficulty, title, content });
  res
    .set('Content-Type', 'application/pdf')
    .set('Content-Disposition', `attachment; filename="${pdfFilename(topic, type)}"`)
    .send(pdf);
}

async function listCourses(req, res) {
  const courses = await Course.find({ user: req.user._id })
    .select('topic difficulty title attempts createdAt')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.json({
    courses: courses.map(({ _id, topic, difficulty, title, attempts = [], createdAt }) => {
      const best = attempts.reduce((top, attempt) => (!top || attempt.score > top.score ? attempt : top), null);
      return {
        id: String(_id), topic, difficulty, title, createdAt,
        attempts: attempts.length,
        best: best && { score: best.score, total: best.total }
      };
    })
  });
}

const getCourse = async (req, res) => res.json({ course: toClient(await findOwnCourse(req)) });

async function deleteCourse(req, res) {
  const course = await findOwnCourse(req);
  await course.deleteOne();
  res.json({ message: 'Course deleted' });
}

// The score is always worked out here from the saved quiz, never taken from the client.
async function recordAttempt(req, res) {
  const course = await findOwnCourse(req);
  const questions = course.quiz?.questions || [];
  const answers = req.body?.answers;
  const isValid = questions.length > 0 && Array.isArray(answers) && answers.length === questions.length &&
    answers.every((answer, i) => Number.isInteger(answer) && answer >= 0 && answer < questions[i].options.length);
  if (!isValid) throw new AppError(400, 'INVALID_ANSWERS', 'Answer every question before submitting.');

  const attempt = {
    answers,
    score: answers.filter((answer, i) => answer === questions[i].correctAnswer).length,
    total: questions.length,
    takenAt: new Date()
  };
  await Course.updateOne(
    { _id: course._id },
    { $push: { attempts: { $each: [attempt], $slice: -MAX_ATTEMPTS_KEPT } } }
  );
  res.status(201).json({ attempt });
}

module.exports = {
  health,
  generateCourse,
  generateQuiz: generatePart('quiz', generator.generateQuiz),
  generateRevision: generatePart('revision', generator.generateRevision),
  downloadPdf,
  listCourses,
  getCourse,
  deleteCourse,
  recordAttempt
};
