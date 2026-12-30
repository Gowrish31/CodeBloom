import { CircleAlert, CircleCheck, Info } from 'lucide-react';

const TONES = {
  error: { icon: CircleAlert, box: 'border-petal-deep/30 bg-petal-pale', mark: 'text-petal-deep' },
  success: { icon: CircleCheck, box: 'border-stem/30 bg-stem-pale', mark: 'text-stem' },
  info: { icon: Info, box: 'border-line bg-mist', mark: 'text-stem' }
};

const Notice = ({ tone = 'info', children, action, className = '' }) => {
  const { icon: Icon, box, mark } = TONES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border px-4 py-3 ${box} ${className}`}
    >
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${mark}`} aria-hidden="true" />
        <div className="min-w-0">{children}</div>
      </div>
      {action}
    </div>
  );
};

export default Notice;
