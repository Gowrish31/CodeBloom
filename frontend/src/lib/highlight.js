import hljs from 'highlight.js/lib/common';

// highlight.js escapes the source, so the result is safe to insert as HTML.
export function highlight(source, language) {
  return hljs.getLanguage(language)
    ? hljs.highlight(source, { language, ignoreIllegals: true }).value
    : null;
}
