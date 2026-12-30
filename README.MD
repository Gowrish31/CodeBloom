# CodeBloom

**Learn. Build. Grow.**

CodeBloom is an AI-powered learning platform for programming and technical subjects. Name a topic and a level, and it writes a study guide, a revision sheet and a quiz on exactly that subject. Courses, quiz scores and progress are saved to a personal library.

The learning journey is **Discover → Learn → Practice → Test → Improve**, drawn as the five petals of the CodeBloom flower. The same flower fills in with your correct answers.

## Features

| Feature | What it does |
|---|---|
| Learning Studio | Generates a course for any technical topic at beginner, intermediate or advanced level |
| Study guide | Objectives, progressive sections with highlighted code, common mistakes, uses, practice tasks with hints, terminology |
| Revision sheet | Essentials, cheat sheet, one compact example, self-check list and a bonus tip |
| Quiz | Five questions, feedback after each submitted answer, results with ideas to revisit, review and retake |
| Library | Saved courses with the best quiz score. Search and delete |
| Videos | YouTube Data API results. Without a key, it says so and links to a YouTube search |
| PDF downloads | Study guide and revision sheet, typeset on the server with PDFKit |
| Accounts | Sign-up and login with bcrypt and JWT. Guests can generate courses but not save them |
| Platforms by age | Curated starting points for younger and new learners on the landing page |

## Tech stack

- **Frontend:** React 19, Vite 6, React Router 7, Tailwind CSS 3, Motion, Lucide, highlight.js
- **Backend:** Node.js, Express 5, Mongoose 9, Helmet, express-rate-limit, PDFKit
- **Services:** MongoDB Atlas, Google Gemini API, YouTube Data API v3

## Structure

```
Backend/
  index.js            Starts the server
  app.js              Express app: security headers, CORS, routes, error handling
  config/             Environment settings and database connection
  routes/             URL to controller mapping
  controllers/        Request handling for users and courses
  middleware/         Authentication, rate limits, error responses
  models/             User and Course schemas
  services/
    geminiClient.js   Timeouts, retries and model fallback for every Gemini call
    courseGenerator.js  Prompts for the guide, revision sheet and quiz
    courseSchema.js   Response schemas, validation and relevance checks
    youtubeService.js, pdfService.js
  test/               API tests

frontend/src/
  pages/              One file per route
  components/ui/      Shared pieces, including the Bloom flower
  components/studio/  The course workspace
  components/landing/ Landing page pieces
  lib/                API client, session, quiz scoring, form validation
```

## How course generation works

1. The API checks the topic and level, then asks Gemini for the guide, revision sheet and quiz at the same time, each with a strict JSON schema.
2. `geminiClient.js` limits each attempt to 22 seconds and the whole request to 80. Temporary failures are retried, then the next model in `GEMINI_MODELS` is used.
3. Every response is validated: enough sections, five questions with four different options, and content that actually covers the requested topic. Unusable responses are retried.
4. If the guide cannot be generated, the learner sees an error. **There is no canned substitute content.** If only the quiz or revision sheet fails, the course opens and that part can be generated again.

## API

All errors have the form `{ "message": "...", "code": "...", "fields": { } }`.

| Method and path | Login | Purpose |
|---|---|---|
| `POST /user/signup` | | Create an account. Returns a token |
| `POST /user/login` | | Log in. Returns a token |
| `GET /user` | Yes | Own profile |
| `PUT /user/:id`, `DELETE /user/:id` | Yes | Update or delete own account |
| `POST /api/generate-course` | Optional | `{ keyword, difficulty }`. Saved when logged in |
| `POST /api/generate-quiz`, `/api/generate-revision` | Optional | Generate one part again |
| `POST /api/generate-pdf` | | `{ type, keyword, difficulty, title, content }`. Returns a PDF |
| `GET /api/courses`, `GET /api/courses/:id` | Yes | Own saved courses |
| `DELETE /api/courses/:id` | Yes | Delete a course |
| `POST /api/courses/:id/attempts` | Yes | `{ answers }`. The server works out the score |
| `GET /health`, `GET /api/health` | | Status |

## Run it locally

You need Node.js 20.19 or newer.

```bash
npm install --prefix Backend
npm install --prefix frontend
cp Backend/.env.example Backend/.env
```

Fill in `Backend/.env`:

| Variable | Required | Notes |
|---|---|---|
| `MONGO_URI` | For accounts | Atlas refuses connections until your IP address is added under Network Access |
| `SECRET` | Yes | Signs login tokens. At least 32 random characters |
| `GEMINI_API_KEY` | For generation | From Google AI Studio |
| `YOUTUBE_API_KEY` | No | Enables video results |
| `GEMINI_MODELS`, `CORS_ORIGINS`, `JWT_EXPIRES_IN`, `PORT` | No | See `Backend/.env.example` for defaults |

Then start both, in separate terminals:

```bash
npm start --prefix Backend
npm run dev --prefix frontend
```

The app opens at http://localhost:5173 and expects the API at http://localhost:8080. Set `VITE_API_URL` to change that.

## Tests

```bash
npm test --prefix Backend
npm test --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
```

Backend tests use a temporary in-memory MongoDB and a local stand-in for Gemini and YouTube, so they need no keys and cost nothing. They cover authentication, access control, scoring, PDFs and AI failures.

## Deployment

`render.yaml` sets up both parts on Render's free plan. The database is a free MongoDB Atlas cluster.

1. In Render, choose **New > Blueprint** and select this repository.
2. Enter `MONGO_URI`, `GEMINI_API_KEY` and `YOUTUBE_API_KEY` when asked. Render generates `SECRET` and links the two addresses.
3. In Atlas, open **Network Access** and allow the ranges shown under the API service's **Connect > Outbound** tab.

The free API sleeps after 15 minutes without visitors, so the next request can take about a minute.

To host elsewhere, set `VITE_API_URL` to the API address when building the frontend, and `CORS_ORIGINS` to the site address on the API.

## Known limits

- Lessons are written by AI and can contain mistakes. The app says so.
- Login tokens are kept in `localStorage` and cannot be revoked before they expire (one day by default).
- There is no password reset or email verification.

## 🔗 Project References

- **Frontend Deployment**: [https://s62-gowrish-capstone-code-bloom-hhg.vercel.app/](https://s62-gowrish-capstone-code-bloom-hhg.vercel.app/)
- **Backend Deployment**: [https://s62-gowrish-capstone-codebloom-1.onrender.com](https://s62-gowrish-capstone-codebloom-1.onrender.com)
- **Figma Design Reference**: [CodeBloom Low-Fidelity Wireframes](https://www.figma.com/design/A58cTwM9PG5Cf1Bwn6ZNys/Capstone-lowfid?node-id=0-1&t=W61AZ7CD7pmpND7k-1)
