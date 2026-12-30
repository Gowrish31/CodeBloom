export const LEVELS = [
  { id: 'beginner', label: 'Beginner', hint: 'New to this' },
  { id: 'intermediate', label: 'Intermediate', hint: 'Know the basics' },
  { id: 'advanced', label: 'Advanced', hint: 'Go deep' }
];

export const levelLabel = (id) => LEVELS.find((level) => level.id === id)?.label || id;

export const EXAMPLE_TOPICS = [
  'Python basics',
  'React hooks',
  'JavaScript closures',
  'CSS grid and flexbox',
  'Binary search trees',
  'SQL joins'
];
