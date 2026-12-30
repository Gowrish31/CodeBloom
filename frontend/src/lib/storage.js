// Keeps unsaved work through a page refresh. It ends when the tab is closed.
const PREFIX = 'codebloom:';

export function readTab(key) {
  try {
    return JSON.parse(sessionStorage.getItem(PREFIX + key));
  } catch {
    return null;
  }
}

export function writeTab(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(PREFIX + key);
    else sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked. The page still works without it.
  }
}
