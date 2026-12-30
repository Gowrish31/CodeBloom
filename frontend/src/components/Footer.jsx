import { Link } from 'react-router-dom';
import Logo from './ui/Logo';

const Footer = () => (
  <footer className="on-dark bg-leaf-deep text-white">
    <div className="page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <Logo />
        <p className="mt-2 text-white/75">Learn. Build. Grow.</p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-white/85">
        <Link to="/studio" className="hover:text-white">Studio</Link>
        <Link to="/library" className="hover:text-white">Library</Link>
        <Link to="/#sample" className="hover:text-white">Sample lesson</Link>
        <Link to="/#stages" className="hover:text-white">Platforms by age</Link>
      </nav>
    </div>
    <div className="page border-t border-white/10 py-5 text-sm text-white/70">
      Lessons are written by AI and can contain mistakes. Check anything important against official documentation.
    </div>
  </footer>
);

export default Footer;
