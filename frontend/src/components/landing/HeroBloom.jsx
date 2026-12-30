import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as M from 'motion/react-m';

const STAGES = [
  { name: 'Discover', text: 'Name a topic and a level. You get a course on exactly that.' },
  { name: 'Learn', text: 'Read a guide that builds from the core idea to real code.' },
  { name: 'Practice', text: 'Try short tasks, with a hint when you get stuck.' },
  { name: 'Test', text: 'Answer five questions and see why each answer is right.' },
  { name: 'Improve', text: 'See which ideas you missed, revise them, and try again.' }
];

const PETAL = 'M0-26C-86-62-92-172 0-214C92-172 86-62 0-26Z';
const SHADE = 'M0-26C86-62 92-172 0-214C34-160 26-80 0-26Z';
const VEIN = 'M0-44C-5-92-3-134 0-172';

// The five learning stages as petals. Each one can be selected to read about it.
const HeroBloom = () => {
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setActive((i) => (i + 1) % STAGES.length), 3600);
    return () => clearInterval(timer);
  }, [touched]);

  const select = (i) => {
    setTouched(true);
    setActive(i);
  };

  return (
    <div className="relative mx-auto w-full max-w-[34rem]">
      <svg viewBox="-240 -232 480 640" className="block w-full overflow-visible" role="group" aria-label="The five stages of learning with CodeBloom">
        {/* Stem and leaves */}
        <path d="M0 0C10 130-14 240 14 420" fill="none" stroke="#2f7d62" strokeWidth="13" strokeLinecap="round" />
        <path d="M4 330C-60 330-128 296-150 236C-82 232-18 262 4 330Z" fill="#2f7d62" />
        <path d="M4 330C-40 282-92 254-150 236C-82 232-18 262 4 330Z" fill="#3f9778" />
        <path d="M6 372C52 372 122 350 158 290C92 280 30 306 6 372Z" fill="#256b53" />
        <path d="M6 372C52 330 104 306 158 290C92 280 30 306 6 372Z" fill="#338567" />

        {STAGES.map((stage, i) => {
          const angle = i * 72;
          const isActive = i === active;
          const radians = ((angle - 90) * Math.PI) / 180;
          return (
            <g
              key={stage.name}
              role="button"
              tabIndex={0}
              aria-pressed={isActive}
              aria-label={`${stage.name}: ${stage.text}`}
              className="cursor-pointer outline-none [&:focus-visible_.edge]:opacity-100"
              onClick={() => select(i)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  select(i);
                }
              }}
            >
              <g transform={`rotate(${angle})`}>
                <g className="petal-grow" style={{ '--petal-scale': isActive ? 1.06 : 0.96, animationDelay: `${i * 0.09}s` }}>
                  <path d={PETAL} className="transition-colors duration-300" fill={isActive ? '#ff7d9f' : '#e0587f'} />
                  <path d={SHADE} fill="#a51f4d" opacity="0.22" />
                  <path d={VEIN} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
                  <path d={PETAL} className="edge opacity-0" fill="none" stroke="#ffcb52" strokeWidth="5" />
                </g>
              </g>
              <text
                x={Math.cos(radians) * 128}
                y={Math.sin(radians) * 128 + 7}
                textAnchor="middle"
                className="petal-label pointer-events-none select-none font-display font-semibold"
                fontSize="20"
                fill="#2b0614"
              >
                {stage.name}
              </text>
            </g>
          );
        })}
        <circle r="36" fill="#ffcb52" />
        <path d="M-12-13-24 0-12 13M12-13 24 0 12 13" fill="none" stroke="#5c3b00" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div className="absolute inset-x-0 bottom-[5%] mx-auto min-h-[6.5rem] w-[88%] rounded-xl bg-white p-4 text-ink sm:w-[22rem]" aria-live={touched ? 'polite' : 'off'}>
        <AnimatePresence mode="wait" initial={false}>
          <M.div key={active} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <p className="font-display text-lg font-semibold">{STAGES[active].name}</p>
            <p className="text-soft">{STAGES[active].text}</p>
          </M.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default HeroBloom;
