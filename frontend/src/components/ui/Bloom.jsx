const PETAL = 'M0 0C-19-10-17-34 0-40C17-34 19-10 0 0Z';
const ANGLES = [0, 72, 144, 216, 288];

/**
 * The CodeBloom flower. Pass `filled` (five booleans) to show a quiz result,
 * or `waiting` to show that work is in progress.
 */
const Bloom = ({ filled, waiting = false, label, className = 'h-8 w-8', emptyClass = 'fill-line' }) => (
  <svg viewBox="-42 -42 84 84" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {ANGLES.map((angle, i) => (
      <g key={angle} transform={`rotate(${angle})`}>
        <path
          d={PETAL}
          className={`transition-colors duration-500 ${!filled || filled[i] ? 'fill-petal' : emptyClass} ${waiting ? 'petal-waiting' : ''}`}
          style={waiting ? { animationDelay: `${i * 0.28}s` } : undefined}
        />
      </g>
    ))}
    <circle r="8" className="fill-pollen" />
  </svg>
);

export default Bloom;
