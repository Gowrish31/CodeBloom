import { useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import { api } from '../../lib/api';

// type: 'guide' or 'revision'
const PdfButton = ({ course, type }) => {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const download = async () => {
    setBusy(true);
    setProblem('');
    try {
      await api.downloadPdf(type, course);
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shrink-0">
      <button type="button" onClick={download} disabled={busy} className="btn btn-secondary">
        {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        {busy ? 'Preparing PDF' : 'Download PDF'}
      </button>
      {problem && <p role="alert" className="mt-2 max-w-[16rem] text-sm text-petal-deep">{problem}</p>}
    </div>
  );
};

export default PdfButton;
