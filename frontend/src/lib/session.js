// Where the login is kept between visits. Never holds a password.
const TOKEN = 'token';
const USER = 'user';

export const SESSION_EXPIRED_EVENT = 'codebloom:session-expired';

export const getToken = () => localStorage.getItem(TOKEN);

export function readUser() {
  try {
    return getToken() ? JSON.parse(localStorage.getItem(USER)) : null;
  } catch {
    return null;
  }
}

export function saveSession({ token, user }) {
  localStorage.setItem(TOKEN, token);
  localStorage.setItem(USER, JSON.stringify({ id: user.id, username: user.username, email: user.email }));
}

export function clearSession() {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(USER);
}
