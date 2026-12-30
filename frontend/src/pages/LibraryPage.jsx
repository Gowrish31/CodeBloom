import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as M from 'motion/react-m';
import { Plus, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Bloom from '../components/ui/Bloom';
import Notice from '../components/ui/Notice';
import { api } from '../lib/api';
import { levelLabel } from '../lib/levels';

const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const DeleteDialog = ({ course, onClose, onDeleted }) => {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => { dialog.current.showModal(); }, []);

  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteCourse(course.id);
      onDeleted(course.id);
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="delete-title" className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-6 text-ink backdrop:bg-leaf-deep/60">
      <h2 id="delete-title" className="text-2xl">Delete this course?</h2>
      <p className="mt-2 text-soft">“{course.title}” and its quiz results will be removed for good.</p>
      {problem && <Notice tone="error" className="mt-4">{problem}</Notice>}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onClose} className="btn btn-secondary">Keep it</button>
        <button type="button" onClick={remove} disabled={busy} className="btn bg-petal-deep text-white hover:bg-[#a51f4b]">{busy ? 'Deleting' : 'Delete course'}</button>
      </div>
    </dialog>
  );
};

const CourseRow = ({ course, onDelete }) => (
  <M.li layout="position" exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="group relative flex items-center gap-4 border-b border-line py-5 transition-colors hover:bg-mist sm:gap-6 sm:px-4">
    <Bloom
      filled={Array.from({ length: 5 }, (_, i) => Boolean(course.best) && i < Math.round((course.best.score / course.best.total) * 5))}
      className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
    />
    <div className="min-w-0 flex-1">
      <h2 className="text-xl">
        <Link to={`/studio/${course.id}`} className="after:absolute after:inset-0 group-hover:text-stem">{course.title}</Link>
      </h2>
      <p className="mt-1 text-soft">{levelLabel(course.difficulty)} · {formatDate(course.createdAt)}</p>
      <p className="mt-0.5 font-medium">{course.best ? `Best score ${course.best.score}/${course.best.total}` : 'Quiz not taken yet'}</p>
    </div>
    <button type="button" onClick={() => onDelete(course)} aria-label={`Delete ${course.title}`} className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-soft transition-colors hover:bg-petal-pale hover:text-petal-deep">
      <Trash2 className="h-5 w-5" aria-hidden="true" />
    </button>
  </M.li>
);

const LibraryPage = () => {
  const [courses, setCourses] = useState(null);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.listCourses(controller.signal)
      .then((result) => setCourses(result.courses))
      .catch((err) => {
        if (err.name !== 'AbortError') setProblem(err.message);
      });
    return () => controller.abort();
  }, [attempt]);

  const taken = (courses || []).filter((course) => course.best);
  const term = query.trim().toLowerCase();
  const shown = (courses || []).filter(({ title, topic }) => `${title} ${topic}`.toLowerCase().includes(term));

  return (
    <div className="page py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl sm:text-5xl">Your library</h1>
          {courses?.length > 0 && (
            <p className="mt-3 text-lg text-soft">
              {courses.length} {courses.length === 1 ? 'course' : 'courses'}
              {taken.length > 0 && `, ${taken.length} with a quiz result, ${Math.round((taken.reduce((sum, { best }) => sum + best.score / best.total, 0) / taken.length) * 100)}% average best score`}
            </p>
          )}
        </div>
        {courses?.length > 0 && <Link to="/studio" className="btn btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> New course</Link>}
      </div>

      {problem && (
        <Notice tone="error" className="mt-8" action={<button type="button" onClick={() => { setProblem(''); setAttempt(attempt + 1); }} className="btn btn-secondary">Try again</button>}>
          {problem}
        </Notice>
      )}

      {!courses && !problem && (
        <div className="mt-10 space-y-8" role="status">
          <span className="sr-only">Loading your courses</span>
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-6"><div className="skeleton h-14 w-14 rounded-full" /><div className="flex-1 space-y-3"><div className="skeleton h-5 w-1/2" /><div className="skeleton h-4 w-1/4" /></div></div>
          ))}
        </div>
      )}

      {courses?.length === 0 && (
        <div className="mt-12 flex flex-col items-start gap-6 rounded-2xl bg-mist p-8 sm:flex-row sm:items-center sm:p-12">
          <Bloom filled={[false, false, false, false, false]} className="h-28 w-28 shrink-0" />
          <div>
            <h2 className="text-2xl">Nothing planted yet</h2>
            <p className="mt-2 max-w-md text-soft">Courses you generate are saved here with your quiz results. Each correct answer opens a petal.</p>
            <Link to="/studio" className="btn btn-primary mt-5">Create your first course</Link>
          </div>
        </div>
      )}

      {courses?.length > 0 && (
        <>
          {courses.length > 5 && (
            <div className="relative mt-8 max-w-sm">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-soft" aria-hidden="true" />
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search your courses" placeholder="Search your courses" className="input pl-12" />
            </div>
          )}
          <ul className="mt-8 border-t border-line">
            <AnimatePresence initial={false}>
              {shown.map((course) => <CourseRow key={course.id} course={course} onDelete={setDeleting} />)}
            </AnimatePresence>
          </ul>
          {shown.length === 0 && <p className="py-10 text-soft">No course matches “{query.trim()}”.</p>}
        </>
      )}

      {deleting && (
        <DeleteDialog
          course={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={(id) => {
            setCourses((current) => current.filter((course) => course.id !== id));
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
};

export default LibraryPage;
