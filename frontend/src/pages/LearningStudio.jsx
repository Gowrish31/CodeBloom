import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import CourseWorkspace from '../components/studio/CourseWorkspace';
import Generating from '../components/studio/Generating';
import TopicForm from '../components/studio/TopicForm';
import Notice from '../components/ui/Notice';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { readTab, writeTab } from '../lib/storage';

const LearningStudio = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [request, setRequest] = useState({ topic: '', difficulty: 'beginner' });
  const [course, setCourse] = useState(() => (location.state?.topic ? null : readTab('course')));
  const [saveFailed, setSaveFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const running = useRef(null);

  // Unsaved courses survive a refresh. Saved ones have their own page.
  useEffect(() => writeTab('course', course), [course]);

  const start = useCallback(async (next) => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setRequest(next);
    setProblem('');
    setCourse(null);
    setBusy(true);
    window.scrollTo({ top: 0 });
    try {
      const result = await api.generateCourse({ keyword: next.topic, difficulty: next.difficulty }, controller.signal);
      if (result.course.id) {
        navigate(`/studio/${result.course.id}`, { state: { course: result.course } });
        return;
      }
      setSaveFailed(result.saveFailed);
      setCourse(result.course);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setProblem(err.message);
    }
    if (running.current === controller) setBusy(false);
  }, [navigate]);

  // A topic typed on the landing page starts straight away.
  const incoming = location.state?.topic;
  useEffect(() => {
    if (!incoming) return undefined;
    // Deferred, so React's development double-mount sends only one request.
    const timer = setTimeout(() => {
      navigate('/studio', { replace: true, state: null });
      start({ topic: incoming, difficulty: 'beginner' });
    }, 0);
    return () => clearTimeout(timer);
  }, [incoming, navigate, start]);

  useEffect(() => () => running.current?.abort(), []);

  const cancel = () => {
    running.current?.abort();
    setBusy(false);
  };

  const reset = () => {
    setCourse(null);
    setSaveFailed(false);
    setRequest({ topic: '', difficulty: request.difficulty });
    navigate('/studio', { replace: true });
  };

  if (busy || incoming) {
    return <div className="page py-12 sm:py-16"><Generating topic={request.topic || incoming} onCancel={cancel} /></div>;
  }

  if (course) {
    return (
      <div className="page py-8 sm:py-10">
        <Notice
          tone={saveFailed ? 'error' : 'info'}
          className="mb-8"
          action={<button type="button" onClick={reset} className="btn btn-secondary"><Plus className="h-4 w-4" aria-hidden="true" /> New course</button>}
        >
          {saveFailed
            ? 'This course could not be saved to your library. Download the PDFs if you want to keep it.'
            : <>This course lasts until you close the tab. {!user && <><Link to="/signup" className="link">Create an account</Link> to save the courses you generate next.</>}</>}
        </Notice>
        <CourseWorkspace key={course.createdAt} course={course} onChange={(changes) => setCourse((current) => ({ ...current, ...changes }))} />
      </div>
    );
  }

  return (
    <div className="page py-12 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="sr-only">Learning Studio</h1>
        {problem && (
          <Notice
            tone="error"
            className="mb-10"
            action={request.topic && <button type="button" onClick={() => start(request)} className="btn btn-secondary">Try again</button>}
          >
            {problem}
          </Notice>
        )}
        <TopicForm initial={request} onStart={start} />
      </div>
    </div>
  );
};

export default LearningStudio;
