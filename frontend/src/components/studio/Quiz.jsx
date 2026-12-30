import { useEffect, useRef, useState } from 'react';
import * as M from 'motion/react-m';
import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { api } from '../../lib/api';
import { conceptsToRevisit, countCorrect, marks } from '../../lib/quiz';
import { readTab, writeTab } from '../../lib/storage';
import Bloom from '../ui/Bloom';
import Notice from '../ui/Notice';
import CodeBlock from './CodeBlock';
import RichText from './RichText';

const Question = ({ question, choice, answer, onChoose, name }) => {
  const checked = answer !== null;
  const right = answer === question.correctAnswer;

  return (
    <div>
      <fieldset disabled={checked}>
        <legend className="font-display text-2xl font-semibold leading-snug"><RichText>{question.question}</RichText></legend>
        {question.code && <CodeBlock code={question.code} />}
        <div className="mt-5 grid gap-3">
          {question.options.map((option, i) => {
            const isCorrect = checked && i === question.correctAnswer;
            const isWrong = checked && i === answer && !right;
            const look = isCorrect
              ? 'border-stem bg-stem-pale'
              : isWrong
                ? 'border-petal-deep bg-petal-pale'
                : checked
                  ? 'border-line text-soft'
                  : choice === i
                    ? 'border-stem bg-mist ring-1 ring-stem'
                    : 'cursor-pointer border-line hover:border-stem';
            return (
              <label key={option} className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-petal-deep ${look}`}>
                <input
                  type="radio"
                  name={name}
                  checked={choice === i}
                  onChange={() => onChoose(i)}
                  className="mt-1 h-4 w-4 shrink-0 accent-stem outline-none"
                />
                <span className="min-w-0 flex-1"><RichText>{option}</RichText></span>
                {isCorrect && <><Check className="mt-0.5 h-5 w-5 shrink-0 text-stem" aria-hidden="true" /><span className="sr-only">Correct answer</span></>}
                {isWrong && <><X className="mt-0.5 h-5 w-5 shrink-0 text-petal-deep" aria-hidden="true" /><span className="sr-only">Your answer, incorrect</span></>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div aria-live="polite">
        {checked && (
          <M.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`mt-5 rounded-xl px-5 py-4 ${right ? 'bg-stem-pale' : 'bg-petal-pale'}`}>
            <p className="font-semibold">{right ? 'Correct' : 'Not quite'}</p>
            <p className="mt-1"><RichText>{question.explanation}</RichText></p>
          </M.div>
        )}
      </div>
    </div>
  );
};

const Results = ({ questions, answers, saveState, onReview, onRetake, onRevise }) => {
  const score = countCorrect(questions, answers);
  const missed = conceptsToRevisit(questions, answers);
  const headline = score === questions.length ? 'Full bloom' : score >= 3 ? 'Growing well' : 'A good start';

  return (
    <M.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid items-center gap-8 sm:grid-cols-[13rem_minmax(0,1fr)]">
      <M.div initial={{ scale: 0.6, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 110, damping: 13 }}>
        <Bloom filled={marks(questions, answers)} className="mx-auto h-44 w-44 sm:h-52 sm:w-52" />
      </M.div>
      <div>
        <h3 className="text-3xl">{headline}</h3>
        <p className="mt-1 text-lg" role="status">You answered {score} of {questions.length} correctly.</p>
        {missed.length > 0 && (
          <>
            <p className="mt-5 font-semibold">Revisit these ideas</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-petal-deep">
              {missed.map((concept) => <li key={concept}><RichText>{concept}</RichText></li>)}
            </ul>
          </>
        )}
        {saveState === 'failed' && <Notice tone="error" className="mt-5">This result could not be saved to your library.</Notice>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={onRetake} className="btn btn-primary"><RotateCcw className="h-4 w-4" aria-hidden="true" /> Retake quiz</button>
          <button type="button" onClick={onReview} className="btn btn-secondary">Review answers</button>
          {missed.length > 0 && <button type="button" onClick={onRevise} className="btn btn-secondary">Open revision sheet</button>}
        </div>
      </div>
    </M.div>
  );
};

const Quiz = ({ course, sample, onAttempt, onRevise }) => {
  const { questions } = course.quiz;
  const key = sample ? 'sample' : course.id || `${course.topic}:${course.createdAt}`;
  const fresh = () => ({ key, index: 0, answers: questions.map(() => null), done: false });

  // Kept for the tab, so a refresh does not lose a half-finished quiz.
  const [state, setState] = useState(() => {
    const kept = sample ? null : readTab('quiz');
    return kept?.key === key && kept.answers.length === questions.length ? kept : fresh();
  });
  const [choice, setChoice] = useState(state.answers[state.index]);
  const [saveState, setSaveState] = useState('');
  const top = useRef(null);

  useEffect(() => {
    if (!sample) writeTab('quiz', state);
  }, [state, sample]);

  const { index, answers, done } = state;
  const isChecked = answers[index] !== null;
  const allAnswered = answers.every((answer) => answer !== null);

  const goTo = (next) => {
    setState({ ...state, index: next, done: false });
    setChoice(answers[next]);
    top.current?.scrollIntoView({ block: 'nearest' });
  };

  const check = () => setState({ ...state, answers: answers.map((answer, i) => (i === index ? choice : answer)) });

  const finish = async () => {
    const alreadySaved = state.recorded;
    setState({ ...state, done: true, recorded: true });
    if (!course.id || alreadySaved) return;
    try {
      const { attempt } = await api.recordAttempt(course.id, answers);
      onAttempt(attempt);
    } catch {
      setSaveState('failed');
    }
  };

  const retake = () => {
    setState(fresh());
    setChoice(null);
    setSaveState('');
  };

  if (done) {
    return (
      <Results
        questions={questions}
        answers={answers}
        saveState={saveState}
        onRetake={retake}
        onReview={() => goTo(0)}
        onRevise={onRevise}
      />
    );
  }

  const isLast = index === questions.length - 1;
  const nextOpen = answers.indexOf(null);

  return (
    <div ref={top} className="max-w-prose scroll-mt-36">
      <nav aria-label="Questions" className="mb-6 flex flex-wrap items-center gap-2">
        {questions.map((question, i) => {
          const answered = answers[i] !== null;
          const right = answers[i] === question.correctAnswer;
          return (
            <button
              key={question.question}
              type="button"
              onClick={() => goTo(i)}
              aria-current={i === index ? 'step' : undefined}
              aria-label={`Question ${i + 1}${answered ? (right ? ', correct' : ', incorrect') : ''}`}
              className={`flex h-11 w-11 items-center justify-center rounded-full border font-display font-semibold transition-colors
                ${answered ? (right ? 'border-stem bg-stem-pale' : 'border-petal-deep bg-petal-pale') : 'border-line hover:border-stem'}
                ${i === index ? 'ring-2 ring-ink ring-offset-2' : ''}`}
            >
              {i + 1}
            </button>
          );
        })}
        <span className="ml-auto text-soft">{answers.filter((a) => a !== null).length} of {questions.length} answered</span>
      </nav>

      <M.div key={index} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}>
        <Question question={questions[index]} choice={choice} answer={answers[index]} onChoose={setChoice} name={`${key}-${index}`} />
      </M.div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0} className="btn btn-ghost">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Previous
        </button>
        {!isChecked ? (
          <button type="button" onClick={check} disabled={choice === null} className="btn btn-primary">Check answer</button>
        ) : allAnswered && isLast ? (
          <button type="button" onClick={finish} className="btn btn-primary">See results</button>
        ) : (
          <button type="button" onClick={() => goTo(isLast ? nextOpen : index + 1)} className="btn btn-primary">
            {isLast ? 'Go to unanswered question' : 'Next question'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

export default Quiz;
