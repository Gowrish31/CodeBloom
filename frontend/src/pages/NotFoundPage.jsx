import { Link } from 'react-router-dom';
import Bloom from '../components/ui/Bloom';

const NotFoundPage = () => (
  <div className="page flex min-h-[70vh] flex-col items-start justify-center py-16">
    <Bloom filled={[true, false, false, false, false]} className="h-20 w-20" />
    <h1 className="mt-6 text-4xl">Nothing grows here</h1>
    <p className="mt-2 text-lg text-soft">This page does not exist, or it has moved.</p>
    <Link to="/studio" className="btn btn-primary mt-6">Go to the studio</Link>
  </div>
);

export default NotFoundPage;
