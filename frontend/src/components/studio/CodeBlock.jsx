import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const CodeBlock = ({ code }) => {
  const [html, setHtml] = useState(null);
  const [copied, setCopied] = useState(false);

  // The highlighter is large, so it loads only once a page shows code.
  useEffect(() => {
    let current = true;
    import('../../lib/highlight')
      .then(({ highlight }) => current && setHtml(highlight(code.source, code.language)))
      .catch(() => {}); // Plain code is still readable.
    return () => { current = false; };
  }, [code]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code.source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access was refused. The code can still be selected by hand.
    }
  };

  return (
    <figure className="on-dark my-5 overflow-hidden rounded-xl bg-leaf-deep text-[#e6f2ec]">
      <div className="flex items-center justify-between border-b border-white/10 pl-4 pr-1 text-sm text-white/75">
        <span>{code.language || 'code'}</span>
        <button type="button" onClick={copy} className="flex min-h-[2.75rem] items-center gap-1.5 rounded-lg px-3 hover:text-white">
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-sm leading-relaxed">
        {html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code.source}</code>}
      </pre>
      {code.caption && <figcaption className="border-t border-white/10 px-4 py-2.5 text-sm text-white/80">{code.caption}</figcaption>}
    </figure>
  );
};

export default CodeBlock;
