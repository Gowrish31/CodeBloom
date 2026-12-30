const PDFDocument = require('pdfkit');

// Embedded fonts, because PDFKit's built-in ones cannot draw characters such as → or ≤.
// The code font must not have ligatures: fontkit crashes measuring them (=> or ===).
const FONTS = {
  body: require.resolve('@expo-google-fonts/ibm-plex-sans/400Regular/IBMPlexSans_400Regular.ttf'),
  bold: require.resolve('@expo-google-fonts/ibm-plex-sans/600SemiBold/IBMPlexSans_600SemiBold.ttf'),
  mono: require.resolve('dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf')
};

const COLOR = { ink: '#12261f', soft: '#52655d', green: '#0b6b4f', pink: '#d6336c', line: '#d5dfda', wash: '#eff5f2' };
const MARGIN = 56;
const FOOTER_SPACE = 24;

function createWriter(title) {
  const doc = new PDFDocument({
    size: 'A4',
    bufferPages: true,
    margins: { top: MARGIN, left: MARGIN, right: MARGIN, bottom: MARGIN + FOOTER_SPACE },
    info: { Title: title, Author: 'CodeBloom', Creator: 'CodeBloom Learning Studio' }
  });
  Object.entries(FONTS).forEach(([name, file]) => doc.registerFont(name, file));

  const width = doc.page.width - MARGIN * 2;
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  const ensure = (height) => {
    if (doc.y + height > bottom()) doc.addPage();
  };

  const hasGlyph = (name, char) => char === '\n' || doc.font(name)._font.font.hasGlyphForCodePoint(char.codePointAt(0));

  // Drops characters a font has no glyph for (emoji, for example), which would
  // otherwise print as empty boxes.
  const printable = (value, name = 'body') =>
    Array.from(value.replace(/\t/g, '  ')).filter((char) => hasGlyph(name, char)).join('');

  // Splits text into { font, text } runs for **bold** and `code`. Symbols that
  // are missing from the text font, such as ∈, are borrowed from the code font.
  function toRuns(value) {
    const runs = [];
    const push = (name, char) => {
      const last = runs[runs.length - 1];
      if (last?.font === name) last.text += char;
      else runs.push({ font: name, text: char });
    };
    value.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).forEach((part) => {
      const isBold = /^\*\*[^*]+\*\*$/.test(part);
      const isCode = /^`[^`]+`$/.test(part);
      const name = isBold ? 'bold' : isCode ? 'mono' : 'body';
      Array.from(isBold ? part.slice(2, -2) : isCode ? part.slice(1, -1) : part).forEach((char) => {
        if (hasGlyph(name, char)) push(name, char);
        else if (hasGlyph('mono', char)) push('mono', char);
      });
    });
    return runs;
  }

  function rich(value, { x = MARGIN, size = 10.5, color = COLOR.ink, gap = 7 } = {}) {
    const runs = toRuns(value);
    ensure(size * 2.6);
    // One shared baseline, because the text and code fonts have different ascents.
    const baseline = -(doc.font('body')._font.ascender / 1000) * size;
    doc.x = x;
    runs.forEach((run, index) => {
      const isCode = run.font === 'mono';
      doc.font(run.font).fontSize(isCode ? size - 0.8 : size).fillColor(isCode ? COLOR.green : color);
      doc.text(run.text, {
        width: width - (x - MARGIN),
        lineGap: 3,
        baseline,
        continued: index < runs.length - 1
      });
    });
    doc.x = MARGIN;
    doc.y += gap;
  }

  function heading(value) {
    ensure(76);
    doc.y += 12;
    const content = printable(value, 'bold');
    doc.font('bold').fontSize(15).fillColor(COLOR.green).text(content, MARGIN, doc.y, { width });
    doc.y += 6;
  }

  function subheading(value) {
    ensure(56);
    doc.y += 6;
    const content = printable(value, 'bold');
    doc.font('bold').fontSize(12).fillColor(COLOR.ink).text(content, MARGIN, doc.y, { width });
    doc.y += 4;
  }

  function item(marker, value) {
    ensure(30);
    const y = doc.y;
    doc.font('bold').fontSize(10.5).fillColor(COLOR.pink).text(marker, MARGIN, y, { width: 18, lineBreak: false });
    doc.y = y;
    rich(value, { x: MARGIN + 18, gap: 4 });
  }

  function list(items, marker = () => '•') {
    items.forEach((value, index) => item(marker(index), value));
    doc.y += 4;
  }

  function code(block) {
    if (!block) return;
    const pad = 10;
    const options = { width: width - pad * 2, lineGap: 2 };
    doc.y += 2;
    // Moves to a new page when the example fits there whole.
    doc.font('mono').fontSize(8.8);
    const total = doc.heightOfString(printable(block.source, 'mono'), options) + pad * 2;
    doc.font('mono').fontSize(8.8);
    if (total < bottom() - MARGIN) ensure(total);
    // Drawn line by line so that a long example can continue on the next page.
    block.source.split('\n').forEach((line, index, lines) => {
      const content = printable(line, 'mono') || ' ';
      doc.font('mono').fontSize(8.8);
      const height = doc.heightOfString(content, options);
      const top = index === 0 ? pad : 0;
      const end = index === lines.length - 1 ? pad : 0;
      ensure(height + top + end);
      const y = doc.y;
      doc.rect(MARGIN, y, width, height + top + end + 0.5).fill(COLOR.wash);
      doc.fillColor(COLOR.ink).text(content, MARGIN + pad, y + top, options);
      doc.y = y + top + height + end;
    });
    doc.x = MARGIN;
    doc.y += 5;
    if (block.caption) rich(block.caption, { size: 9, color: COLOR.soft });
    doc.y += 4;
  }

  function cover(kind, heading1, meta) {
    doc.font('bold').fontSize(10).fillColor(COLOR.pink).text('CodeBloom', MARGIN, MARGIN);
    doc.y += 10;
    const name = printable(heading1, 'bold');
    doc.font('bold').fontSize(24).fillColor(COLOR.ink).text(name, { width });
    doc.y += 4;
    const details = printable(`${kind} · ${meta}`);
    doc.font('body').fontSize(10.5).fillColor(COLOR.soft).text(details, { width });
    doc.y += 10;
    doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + width, doc.y).lineWidth(1).strokeColor(COLOR.line).stroke();
    doc.y += 14;
  }

  function finish() {
    const { start, count } = doc.bufferedPageRange();
    const label = printable(title);
    for (let i = start; i < start + count; i += 1) {
      doc.switchToPage(i);
      // Without this, writing inside the bottom margin would add a blank page.
      doc.page.margins.bottom = 0;
      const y = doc.page.height - MARGIN + 6;
      doc.font('body').fontSize(8.5).fillColor(COLOR.soft);
      doc.text(label, MARGIN, y, { width: width - 80, height: 12, ellipsis: true, lineBreak: false });
      doc.text(`Page ${i + 1} of ${count}`, MARGIN + width - 80, y, { width: 80, align: 'right', lineBreak: false });
    }
    doc.end();
  }

  return { doc, rich, heading, subheading, list, code, cover, finish };
}

function writeGuide(w, guide) {
  w.rich(guide.overview, { size: 11.5, gap: 10 });
  if (guide.objectives.length) {
    w.heading('What you will learn');
    w.list(guide.objectives);
  }
  guide.sections.forEach((section, index) => {
    w.heading(`${index + 1}. ${section.heading}`);
    section.paragraphs.forEach((paragraph) => w.rich(paragraph));
    if (section.points.length) w.list(section.points);
    w.code(section.code);
    if (section.keyIdea) w.rich(`**Key idea:** ${section.keyIdea}`, { color: COLOR.green });
  });
  if (guide.terminology.length) {
    w.heading('Terminology');
    guide.terminology.forEach(({ term, definition }) => w.rich(`**${term.replace(/[*`]/g, '')}:** ${definition}`));
  }
  if (guide.mistakes.length) {
    w.heading('Common mistakes');
    guide.mistakes.forEach(({ mistake, fix }) => {
      w.list([mistake], () => '×');
      w.rich(`**Fix:** ${fix}`, { x: MARGIN + 18 });
    });
  }
  if (guide.applications.length) {
    w.heading('Where it is used');
    w.list(guide.applications);
  }
  if (guide.practice.length) {
    w.heading('Practice');
    guide.practice.forEach(({ task, hint }, index) => {
      w.list([task], () => `${index + 1}.`);
      w.rich(`Hint: ${hint}`, { x: MARGIN + 18, size: 9.5, color: COLOR.soft });
    });
  }
}

function writeRevision(w, revision) {
  w.rich(revision.summary, { size: 11.5, gap: 10 });
  w.heading('Essentials');
  w.list(revision.essentials);
  if (revision.cheatSheet.length) {
    w.heading('Cheat sheet');
    revision.cheatSheet.forEach(({ label, detail }) => {
      w.subheading(label.replace(/[*`]/g, ''));
      w.rich(detail);
    });
  }
  if (revision.code) {
    w.heading('In one example');
    w.code(revision.code);
  }
  if (revision.checklist.length) {
    w.heading('Check yourself');
    w.list(revision.checklist, (index) => `${index + 1}.`);
  }
  if (revision.bonusTip) {
    w.heading('Bonus tip');
    w.rich(revision.bonusTip);
  }
}

const DOCUMENTS = {
  guide: { kind: 'Study guide', suffix: 'study_guide', write: writeGuide },
  revision: { kind: 'Quick revision sheet', suffix: 'quick_revision', write: writeRevision }
};

const pdfFilename = (topic, type) => {
  const base = topic.normalize('NFKD').replace(/\+/g, 'p').replace(/#/g, '_sharp').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${base.slice(0, 60) || 'codebloom'}_${DOCUMENTS[type].suffix}.pdf`;
};

function createPdf({ type, topic, difficulty, title, content }) {
  const { kind, write } = DOCUMENTS[type];
  const level = difficulty[0].toUpperCase() + difficulty.slice(1);
  return new Promise((resolve, reject) => {
    const w = createWriter(`${title} · ${kind}`);
    const chunks = [];
    w.doc.on('data', (chunk) => chunks.push(chunk));
    w.doc.on('end', () => resolve(Buffer.concat(chunks)));
    w.doc.on('error', reject);
    w.cover(kind, title, `${topic} · ${level}`);
    write(w, content);
    w.finish();
  });
}

module.exports = { createPdf, pdfFilename };
