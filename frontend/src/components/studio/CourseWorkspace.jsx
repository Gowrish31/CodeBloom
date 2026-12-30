import { useId, useRef, useState } from 'react';
import * as M from 'motion/react-m';
import { BookOpen, CircleHelp, Play, Zap } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { levelLabel } from '../../lib/levels';
import { guideOutline } from '../../lib/outline';
import { bestAttempt } from '../../lib/quiz';
import Bloom from '../ui/Bloom';
import MissingPart from './MissingPart';
import PdfButton from './PdfButton';
import Quiz from './Quiz';
import Resources from './Resources';
import RevisionSheet from './RevisionSheet';
import StudyGuide from './StudyGuide';

const VIEWS = [
  { id: 'guide', label: 'Study guide', icon: BookOpen },
  { id: 'revision', label: 'Revision', icon: Zap },
  { id: 'quiz', label: 'Quiz', icon: CircleHelp },
  { id: 'videos', label: 'Videos', icon: Play }
];

/**
 * Everything generated for one topic. `onChange` receives the changed fields.
 * With `sample`, it runs as the landing page demo and leaves the URL alone.
 */
const CourseWorkspace = ({ course, onChange, sample = false }) => {
  const prefix = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [params, setParams] = useSearchParams();
  const [sampleView, setSampleView] = useState('guide');
  const top = useRef(null);

  const views = sample ? VIEWS.filter(({ id }) => id !== 'videos') : VIEWS;
  const requested = sample ? sampleView : params.get('view');
  const view = views.some(({ id }) => id === requested) ? requested : 'guide';
  const best = bestAttempt(course.attempts);

  const show = (id) => {
    if (sample) setSampleView(id);
    else setParams(id === 'guide' ? {} : { view: id }, { replace: true, preventScrollReset: true });
    const box = top.current?.getBoundingClientRect();
    if (box && box.top < 0) top.current.scrollIntoView();
  };

  // Arrow keys move between tabs, as expected of a tab list.
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = views[(views.findIndex(({ id }) => id === view) + step + views.length) % views.length].id;
    show(next);
    document.getElementById(`${prefix}-tab-${next}`)?.focus();
  };

  const missing = (part, name) => <MissingPart course={course} part={part} name={name} onReady={onChange} />;
  const TitleTag = sample ? 'h3' : 'h1';

  return (
    <div ref={top} className="scroll-mt-20">
      <header className="flex flex-wrap items-center justify-between gap-6">
        <div className="min-w-0 flex-1 basis-72">
          <TitleTag className="text-3xl font-semibold sm:text-4xl">{course.title}</TitleTag>
          <p className="mt-2 text-soft">{course.topic} · {levelLabel(course.difficulty)}</p>
        </div>
        {best && (
          <p className="flex items-center gap-3">
            <Bloom filled={Array.from({ length: 5 }, (_, i) => i < Math.round((best.score / best.total) * 5))} className="h-12 w-12" />
            <span><span className="block font-semibold">Best score {best.score}/{best.total}</span><span className="text-sm text-soft">{course.attempts.length} {course.attempts.length === 1 ? 'attempt' : 'attempts'}</span></span>
          </p>
        )}
      </header>

      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
        <aside className={`z-20 bg-white lg:static lg:mx-0 lg:px-0 ${sample ? '' : 'sticky top-16 -mx-5 px-5'}`}>
          <div className={sample ? '' : 'lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto'}>
            <div
              role="tablist"
              aria-label="Course parts"
              onKeyDown={onKeyDown}
              className="flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none] lg:flex-col lg:border-0"
            >
              {views.map(({ id, label, icon }) => {
                const Icon = icon;
                const selected = id === view;
                return (
                  <button
                    key={id}
                    id={`${prefix}-tab-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${prefix}-panel`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => show(id)}
                    className={`relative flex min-h-[3rem] shrink-0 items-center gap-2 whitespace-nowrap px-3 font-medium transition-colors -outline-offset-2 lg:gap-3 lg:rounded-lg lg:px-4
                      ${selected ? 'text-ink' : 'text-soft hover:text-ink'}`}
                  >
                    {selected && <M.span layoutId={`${prefix}-mark`} transition={{ duration: 0.2 }} className="absolute inset-x-0 bottom-0 h-0.5 bg-petal lg:inset-0 lg:h-full lg:rounded-lg lg:bg-stem-pale" />}
                    <Icon className="relative hidden h-[1.125rem] w-[1.125rem] sm:block" aria-hidden="true" />
                    <span className="relative">{label}</span>
                  </button>
                );
              })}
            </div>

            {view === 'guide' && (
              <nav aria-label="In this guide" className="mt-6 hidden border-t border-line pt-5 lg:block">
                <p className="px-4 font-semibold">In this guide</p>
                <ul className="mt-1">
                  {guideOutline(course.guide, prefix).map(({ id, label }) => (
                    <li key={id}>
                      <button type="button" onClick={() => document.getElementById(id)?.scrollIntoView()} className="w-full rounded-lg px-4 py-1.5 text-left leading-snug text-soft -outline-offset-2 transition-colors hover:bg-mist hover:text-ink">
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </aside>

        <M.div
          key={view}
          id={`${prefix}-panel`}
          role="tabpanel"
          aria-labelledby={`${prefix}-tab-${view}`}
          className="min-w-0 pt-7 lg:pt-0"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold text-stem">{views.find(({ id }) => id === view).label}</h2>
            {!sample && (view === 'guide' || view === 'revision') && course[view] && <PdfButton key={view} course={course} type={view} />}
          </div>
          {view === 'guide' && <StudyGuide guide={course.guide} prefix={prefix} />}
          {view === 'revision' && (course.revision ? <RevisionSheet revision={course.revision} /> : missing('revision', 'revision sheet'))}
          {view === 'quiz' && (course.quiz
            ? (
              <Quiz
                course={course}
                sample={sample}
                onRevise={() => show('revision')}
                onAttempt={(attempt) => onChange({ attempts: [...course.attempts, attempt] })}
              />
            )
            : missing('quiz', 'quiz'))}
          {view === 'videos' && <Resources topic={course.topic} videos={course.videos} />}
        </M.div>
      </div>
    </div>
  );
};

export default CourseWorkspace;
