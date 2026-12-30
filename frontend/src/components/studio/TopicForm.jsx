import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { EXAMPLE_TOPICS, LEVELS } from '../../lib/levels';

const MAX_LENGTH = 120;

const TopicForm = ({ initial, onStart }) => {
  const [topic, setTopic] = useState(initial.topic);
  const [difficulty, setDifficulty] = useState(initial.difficulty);
  const [missing, setMissing] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    if (!topic.trim()) {
      setMissing(true);
      event.currentTarget.elements.topic.focus();
      return;
    }
    onStart({ topic: topic.trim(), difficulty });
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="topic" className="block font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
        What do you want to learn?
      </label>
      <input
        id="topic"
        name="topic"
        value={topic}
        maxLength={MAX_LENGTH}
        autoComplete="off"
        onChange={(event) => {
          setTopic(event.target.value);
          setMissing(false);
        }}
        aria-invalid={missing}
        aria-describedby="topic-note"
        placeholder="Name one topic, such as SQL joins"
        className="input mt-6 py-4 text-xl"
      />
      <p id="topic-note" className={`mt-2 ${missing ? 'text-petal-deep' : 'text-soft'}`}>
        {missing ? 'Enter a topic first.' : 'A narrow topic gives a better lesson than a broad one.'}
      </p>

      <fieldset className="mt-7">
        <legend className="mb-2 font-medium">Your level</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {LEVELS.map(({ id, label, hint }) => (
            <label
              key={id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-petal-deep
                ${difficulty === id ? 'border-stem bg-stem-pale' : 'border-line hover:border-stem'}`}
            >
              <input type="radio" name="difficulty" value={id} checked={difficulty === id} onChange={() => setDifficulty(id)} className="h-4 w-4 accent-stem outline-none" />
              <span><span className="block font-medium leading-snug">{label}</span><span className="block text-sm text-soft">{hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="btn btn-primary mt-7 w-full px-7 py-3.5 text-lg sm:w-auto">
        Create my course <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="mt-10 border-t border-line pt-6">
        <p className="font-medium">Or start with one of these</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_TOPICS.map((example) => (
            <button key={example} type="button" onClick={() => onStart({ topic: example, difficulty })} className="min-h-[2.75rem] rounded-full bg-mist px-4 transition-colors hover:bg-stem-pale">
              {example}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
};

export default TopicForm;
