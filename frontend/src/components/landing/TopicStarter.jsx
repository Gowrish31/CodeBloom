import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// A real entry point: submitting opens the studio and starts the course.
const TopicStarter = ({ id, examples }) => {
  const [topic, setTopic] = useState('');
  const navigate = useNavigate();
  const start = (value) => navigate('/studio', { state: value.trim() ? { topic: value.trim() } : null });

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          start(topic);
        }}
        className="flex flex-col gap-2 rounded-xl bg-white p-2 sm:flex-row"
      >
        <label htmlFor={id} className="sr-only">What do you want to learn?</label>
        <input
          id={id}
          value={topic}
          maxLength={120}
          onChange={(event) => setTopic(event.target.value)}
          placeholder="What do you want to learn?"
          className="min-h-[3rem] min-w-0 flex-1 rounded-lg px-4 text-lg text-ink placeholder:text-[#5f746a] focus:outline-none focus:ring-2 focus:ring-stem"
        />
        <button type="submit" className="btn btn-bloom min-h-[3rem] px-6 text-lg">
          Start learning <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-white/75">Or try</span>
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => start(example)}
            className="min-h-[2.5rem] rounded-full border border-white/25 px-4 text-white transition-colors hover:border-white hover:bg-white/10"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TopicStarter;
