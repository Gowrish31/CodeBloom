import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const Field = ({ label, error, hint, type = 'text', ...input }) => {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const note = error || hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          className={`input ${isPassword ? 'pr-12' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed(!revealed)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-lg text-soft hover:text-ink"
            aria-label={revealed ? 'Hide password' : 'Show password'}
          >
            {revealed ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-petal-deep' : 'text-soft'}`}>{note}</p>
      )}
    </div>
  );
};

export default Field;
