import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { api } from '../../lib/api';
import Notice from '../ui/Notice';

// Shown when the AI could not write one part of a course. part: 'quiz' or 'revision'
const MissingPart = ({ course, part, name, onReady }) => {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const generate = async () => {
    setBusy(true);
    setProblem('');
    try {
      const result = await api.generatePart(part, { keyword: course.topic, difficulty: course.difficulty, courseId: course.id });
      onReady({ [part]: result[part] });
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-prose rounded-xl bg-mist p-6">
      <h3 className="text-xl">The {name} is missing</h3>
      <p className="mt-1.5 text-soft">The AI service could not finish this part. The rest of your course is ready.</p>
      {problem && <Notice tone="error" className="mt-4">{problem}</Notice>}
      <button type="button" onClick={generate} disabled={busy} className="btn btn-primary mt-5">
        {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {busy ? `Writing the ${name}` : `Generate the ${name}`}
      </button>
    </div>
  );
};

export default MissingPart;
