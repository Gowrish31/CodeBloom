const express = require('express');
const courses = require('../controllers/courseController');
const { requireDatabase, requireAuth, optionalAuth } = require('../middleware/userMiddleware');
const { generationLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.get('/health', courses.health);

// Open to guests. Courses are saved only for signed-in learners.
router.post('/generate-course', generationLimiter, optionalAuth, courses.generateCourse);
router.post('/generate-quiz', generationLimiter, optionalAuth, courses.generateQuiz);
router.post('/generate-revision', generationLimiter, optionalAuth, courses.generateRevision);
router.post('/generate-pdf', courses.downloadPdf);

router.use('/courses', requireDatabase, requireAuth);
router.get('/courses', courses.listCourses);
router.get('/courses/:id', courses.getCourse);
router.delete('/courses/:id', courses.deleteCourse);
router.post('/courses/:id/attempts', courses.recordAttempt);

module.exports = router;
