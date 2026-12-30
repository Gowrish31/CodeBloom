import { getToken, SESSION_EXPIRED_EVENT } from './session';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { code, status, fields } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields || {};
  }
}

async function send(path, { method = 'GET', body, signal } = {}) {
  const token = getToken();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: body && JSON.stringify(body)
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('We could not reach the CodeBloom server. Check your connection and try again.', { code: 'NETWORK' });
  }
  if (response.ok) return response;

  const problem = await response.json().catch(() => ({}));
  if (problem.code === 'SESSION_EXPIRED') window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  throw new ApiError(problem.message || `The server responded with an error (${response.status}).`, {
    ...problem,
    status: response.status
  });
}

const json = async (path, options) => (await send(path, options)).json();

export const api = {
  signup: (body) => json('/user/signup', { method: 'POST', body }),
  login: (body) => json('/user/login', { method: 'POST', body }),

  generateCourse: (body, signal) => json('/api/generate-course', { method: 'POST', body, signal }),
  // part: 'quiz' or 'revision'
  generatePart: (part, body) => json(`/api/generate-${part}`, { method: 'POST', body }),

  listCourses: (signal) => json('/api/courses', { signal }),
  getCourse: (id, signal) => json(`/api/courses/${id}`, { signal }),
  deleteCourse: (id) => json(`/api/courses/${id}`, { method: 'DELETE' }),
  recordAttempt: (id, answers) => json(`/api/courses/${id}/attempts`, { method: 'POST', body: { answers } }),

  // type: 'guide' or 'revision'
  async downloadPdf(type, { topic, difficulty, title, [type]: content }) {
    const response = await send('/api/generate-pdf', {
      method: 'POST',
      body: { type, keyword: topic, difficulty, title, content }
    });
    const header = response.headers.get('Content-Disposition') || '';
    const filename = header.match(/filename="([^"]+)"/)?.[1] || 'codebloom.pdf';
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
