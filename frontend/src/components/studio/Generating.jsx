import { useEffect, useState } from 'react';
import Bloom from '../ui/Bloom';

const SLOW_AFTER = 25;

const Generating = ({ topic, onCancel }) => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="grid gap-12 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <div>
        <Bloom waiting className="h-32 w-32" />
        <div role="status">
          <h1 className="mt-6 text-3xl [overflow-wrap:anywhere]">Growing your course on {topic}</h1>
          <p className="mt-3 text-soft">
            {seconds < SLOW_AFTER
              ? 'The study guide, revision sheet and quiz are being written together. This usually takes 10 to 30 seconds.'
              : 'The AI service is busy, so this is taking longer than usual. We are retrying for you.'}
          </p>
        </div>
        <p className="mt-3 tabular-nums text-soft" aria-hidden="true">{seconds}s</p>
        <button type="button" onClick={onCancel} className="btn btn-secondary mt-5">Cancel</button>
      </div>
      <div className="space-y-4" aria-hidden="true">
        <div className="skeleton h-9 w-3/5" />
        {['w-full', 'w-11/12', 'w-4/5'].map((width) => <div key={width} className={`skeleton h-4 ${width}`} />)}
        <div className="h-3" />
        <div className="skeleton h-40 w-full rounded-xl" />
        <div className="h-3" />
        {['w-2/5', 'w-full', 'w-5/6'].map((width) => <div key={width} className={`skeleton h-4 ${width}`} />)}
      </div>
    </div>
  );
};

export default Generating;
