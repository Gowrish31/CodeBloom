// Mirrors the checks in Backend/utils/validate.js, for immediate feedback.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateSignup({ username, email, password, confirmPassword }) {
  const errors = {};
  const name = username.trim();
  if (name.length < 2 || name.length > 40) errors.username = 'Use between 2 and 40 characters.';
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  else if (new TextEncoder().encode(password).length > 72) errors.password = 'Use at most 72 characters.';
  if (confirmPassword !== password) errors.confirmPassword = 'The passwords do not match.';
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}
