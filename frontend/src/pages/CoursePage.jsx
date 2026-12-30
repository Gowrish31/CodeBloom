import { useEffect, useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import CourseWorkspace from '../components/studio/CourseWorkspace';
import Bloom from '../components/ui/Bloom';
import { api } from '../lib/api';

// A course saved in the learner's library.
const CoursePage = () => {
  const { courseId } = useParams();
  const { state } = useLocation();
  const [course, setCourse] = useState(state?.course?.id === courseId ? state.course : null);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.getCourse(courseId, controller.signal)
      .then((result) => setCourse(result.course))
      .catch((err) => {
        if (err.name !== 'AbortError') setProblem(err.message);
      });
    return () => controller.abort();
  }, [courseId, attempt]);

  useEffect(() => {
    if (course) document.title = `${course.title} | CodeBloom`;
  }, [course]);

  if (!course && problem) {
    return (
      <div className="page py-20" role="alert">
        <h1 className="text-3xl">We could not open this course</h1>
        <p className="mt-2 text-lg text-soft">{problem}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => { setProblem(''); setAttempt(attempt + 1); }} className="btn btn-primary">Try again</button>
          <Link to="/library" className="btn btn-secondary">Go to your library</Link>
        </div>
      </div>
    );
  }
  if (!course) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status">
        <Bloom waiting className="h-14 w-14" /><span className="sr-only">Opening your course</span>
      </div>
    );
  }

  return (
    <div className="page py-6 sm:py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link to="/library" className="btn btn-ghost -ml-3"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Library</Link>
        <Link to="/studio" className="btn btn-secondary"><Plus className="h-4 w-4" aria-hidden="true" /> New course</Link>
      </div>
      <CourseWorkspace key={course.id} course={course} onChange={(changes) => setCourse((current) => ({ ...current, ...changes }))} />
    </div>
  );
};

export default CoursePage;
