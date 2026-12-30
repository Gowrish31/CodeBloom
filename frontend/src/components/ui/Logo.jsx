import { Link } from 'react-router-dom';
import Bloom from './Bloom';

const Logo = ({ className = '' }) => (
  <Link to="/" className={`inline-flex items-center gap-2 font-display text-xl font-semibold tracking-tight ${className}`}>
    <Bloom />
    CodeBloom
  </Link>
);

export default Logo;
