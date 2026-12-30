import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as M from 'motion/react-m';
import { ChevronDown } from 'lucide-react';
import CodeBlock from './CodeBlock';
import RichText from './RichText';

const List = ({ items }) => (
  <ul className="my-4 list-disc space-y-2 pl-5 marker:text-petal-deep">
    {items.map((item) => <li key={item} className="pl-1"><RichText>{item}</RichText></li>)}
  </ul>
);

const Section = ({ id, title, children }) => (
  <section id={id} className="mt-12 scroll-mt-32 first:mt-0">
    <h3 className="mb-3 text-2xl">{title}</h3>
    {children}
  </section>
);

const PracticeTask = ({ task, hint, number }) => {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-xl border border-line p-4 sm:p-5">
      <p className="flex gap-3">
        <span className="font-display font-semibold text-petal-deep">{number}</span>
        <span className="min-w-0"><RichText>{task}</RichText></span>
      </p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn btn-ghost mt-1 text-stem">
        {open ? 'Hide hint' : 'Show hint'}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <M.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <p className="px-3 pt-1 text-soft"><RichText>{hint}</RichText></p>
          </M.div>
        )}
      </AnimatePresence>
    </li>
  );
};

const StudyGuide = ({ guide, prefix }) => (
  <article className="max-w-prose text-[1.0625rem] leading-[1.7]">
    <p className="text-xl leading-relaxed"><RichText>{guide.overview}</RichText></p>

    {guide.objectives.length > 0 && (
      <div className="my-8 rounded-xl bg-mist p-5 sm:p-6">
        <h3 className="text-lg">What you will be able to do</h3>
        <List items={guide.objectives} />
      </div>
    )}

    {guide.sections.map((section, i) => (
      <Section key={section.heading} id={`${prefix}-${i}`} title={section.heading}>
        <div className="space-y-4">
          {section.paragraphs.map((paragraph) => <p key={paragraph}><RichText>{paragraph}</RichText></p>)}
        </div>
        {section.points.length > 0 && <List items={section.points} />}
        {section.code && <CodeBlock code={section.code} />}
        {section.keyIdea && (
          <p className="mt-5 rounded-xl bg-stem-pale px-5 py-4">
            <strong className="font-semibold text-stem-dark">Key idea. </strong>
            <RichText>{section.keyIdea}</RichText>
          </p>
        )}
      </Section>
    ))}

    {guide.mistakes.length > 0 && (
      <Section id={`${prefix}-mistakes`} title="Common mistakes">
        <dl className="divide-y divide-line border-y border-line">
          {guide.mistakes.map(({ mistake, fix }) => (
            <div key={mistake} className="py-4">
              <dt className="font-semibold"><RichText>{mistake}</RichText></dt>
              <dd className="mt-1 text-soft"><RichText>{fix}</RichText></dd>
            </div>
          ))}
        </dl>
      </Section>
    )}

    {guide.applications.length > 0 && (
      <Section id={`${prefix}-uses`} title="Where it is used"><List items={guide.applications} /></Section>
    )}

    {guide.practice.length > 0 && (
      <Section id={`${prefix}-practice`} title="Practice">
        <ol className="space-y-3">
          {guide.practice.map((item, i) => <PracticeTask key={item.task} {...item} number={i + 1} />)}
        </ol>
      </Section>
    )}

    {guide.terminology.length > 0 && (
      <Section id={`${prefix}-terms`} title="Terminology">
        <dl className="space-y-3">
          {guide.terminology.map(({ term, definition }) => (
            <div key={term}>
              <dt className="inline font-semibold"><RichText>{term}</RichText>: </dt>
              <dd className="inline"><RichText>{definition}</RichText></dd>
            </div>
          ))}
        </dl>
      </Section>
    )}
  </article>
);

export default StudyGuide;
