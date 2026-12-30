// The headings shown in the workspace sidebar, matching the ids in StudyGuide.
export const guideOutline = (guide, prefix) => [
  ...guide.sections.map(({ heading }, i) => ({ id: `${prefix}-${i}`, label: heading })),
  ...(guide.mistakes.length ? [{ id: `${prefix}-mistakes`, label: 'Common mistakes' }] : []),
  ...(guide.applications.length ? [{ id: `${prefix}-uses`, label: 'Where it is used' }] : []),
  ...(guide.practice.length ? [{ id: `${prefix}-practice`, label: 'Practice' }] : []),
  ...(guide.terminology.length ? [{ id: `${prefix}-terms`, label: 'Terminology' }] : [])
];
