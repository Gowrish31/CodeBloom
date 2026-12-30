import { ArrowUpRight } from 'lucide-react';
import * as M from 'motion/react-m';
import HeroBloom from '../components/landing/HeroBloom';
import TopicStarter from '../components/landing/TopicStarter';
import CourseWorkspace from '../components/studio/CourseWorkspace';
import sampleCourse from '../data/sampleCourse.json';

const PARTS = [
  { name: 'Study guide', text: 'Explains the core idea first, then works up to real code, common mistakes and where the topic is used.' },
  { name: 'Revision sheet', text: 'One page with the facts, syntax and self-checks you need the night before.' },
  { name: 'Quiz', text: 'Five questions that make you predict output and spot bugs, each with an explanation.' },
  { name: 'Video lessons', text: 'Matching tutorials from YouTube, for when you would rather watch.' },
  { name: 'PDF downloads', text: 'The guide and the revision sheet as clean documents to print or keep offline.' }
];

const STARTING_POINTS = [
  {
    age: 'Ages 6 to 10',
    text: 'Playful, visual programming with blocks and simple games.',
    platforms: [['Code.org', 'https://code.org'], ['Scratch', 'https://scratch.mit.edu'], ['Blockly Games', 'https://blockly.games']]
  },
  {
    age: 'Ages 10 to 16',
    text: 'Interactive lessons with creative projects and challenges.',
    platforms: [['Khan Academy', 'https://www.khanacademy.org/computing'], ['CodeCombat', 'https://codecombat.com'], ['p5.js', 'https://p5js.org']]
  },
  {
    age: 'Ages 16 and up',
    text: 'Complete paths towards professional development.',
    platforms: [['freeCodeCamp', 'https://www.freecodecamp.org'], ['The Odin Project', 'https://www.theodinproject.com'], ['CS50', 'https://cs50.harvard.edu/x']]
  }
];

const Reveal = ({ children, className }) => (
  <M.div
    className={className}
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }}
    transition={{ duration: 0.45, ease: 'easeOut' }}
  >
    {children}
  </M.div>
);

const LandingPage = () => (
  <>
    <section className="on-dark overflow-hidden bg-leaf text-white">
      <div className="page grid items-center gap-10 pt-12 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:pt-8">
        <div className="lg:pb-16">
          <h1 className="text-[2.75rem] leading-[1.03] sm:text-6xl lg:text-[3.25rem] xl:text-[3.9rem]"><span className="block">Name a topic.</span> Grow a whole course.</h1>
          <p className="mt-5 max-w-xl text-xl leading-relaxed text-white/85">
            CodeBloom writes you a study guide, a revision sheet and a quiz on the exact technical subject you ask for, at your level.
          </p>
          <div className="mt-8 max-w-xl">
            <TopicStarter id="hero-topic" examples={['JavaScript closures', 'SQL joins', 'Big O notation']} />
          </div>
          <p className="mt-6"><a href="#sample" className="font-medium text-white underline decoration-petal decoration-2 underline-offset-4 hover:decoration-white">See a finished lesson first</a></p>
        </div>
        <HeroBloom />
      </div>
    </section>

    <section className="bg-mist">
      <div className="page grid gap-x-16 gap-y-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <Reveal>
          <h2 className="text-4xl sm:text-5xl lg:sticky lg:top-28">One topic, five ways to learn it</h2>
        </Reveal>
        <dl className="divide-y divide-line border-y border-line">
          {PARTS.map(({ name, text }) => (
            <Reveal key={name} className="grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
              <dt className="font-display text-xl font-semibold">{name}</dt>
              <dd className="text-lg text-soft">{text}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>

    <section id="stages" className="page py-16 sm:py-24">
      <Reveal className="max-w-2xl">
        <h2 className="text-4xl sm:text-5xl">Starting from zero?</h2>
        <p className="mt-4 text-lg text-soft">These platforms suit different ages. Use CodeBloom alongside them whenever an idea will not click.</p>
      </Reveal>
      <div className="mt-10 grid gap-10 md:grid-cols-3">
        {STARTING_POINTS.map(({ age, text, platforms }) => (
          <Reveal key={age}>
            <h3 className="text-2xl">{age}</h3>
            <p className="mt-2 text-soft md:min-h-[3.25rem]">{text}</p>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {platforms.map(([name, url]) => (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="group flex min-h-[3rem] items-center justify-between font-medium transition-colors hover:text-stem">
                    {name}
                    <ArrowUpRight className="h-5 w-5 text-soft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </section>

    <section id="sample" className="bg-mist">
      <div className="page py-16 sm:py-24">
      <Reveal className="max-w-2xl">
        <h2 className="text-4xl sm:text-5xl">This is what comes back</h2>
        <p className="mt-4 text-lg text-soft">
          A real lesson CodeBloom generated for “JavaScript closures”, shortened a little. Switch between its parts and take the quiz.
        </p>
      </Reveal>
      <div className="mt-10 rounded-2xl border border-line bg-white p-4 sm:p-8">
        <CourseWorkspace course={sampleCourse} sample />
      </div>
      </div>
    </section>

    <section className="on-dark bg-leaf text-white">
      <div className="page py-16 sm:py-24">
        <Reveal className="mx-auto max-w-2xl">
          <h2 className="text-4xl sm:text-5xl">What have you been meaning to understand?</h2>
          <p className="mb-8 mt-4 text-lg text-white/85">You can try it without an account. Sign up when you want to keep your courses and quiz results.</p>
          <TopicStarter id="closing-topic" examples={['React hooks', 'Recursion', 'HTTP caching']} />
        </Reveal>
      </div>
    </section>
  </>
);

export default LandingPage;
