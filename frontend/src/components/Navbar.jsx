import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as M from 'motion/react-m';
import { LogOut, Menu, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './ui/Logo';
import { useAuth } from '../lib/auth';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const dark = pathname === '/';

  useEffect(() => setOpen(false), [pathname]);

  // Leaves first and logs out on arrival. Logging out on a protected page
  // would make its guard redirect to the login page instead.
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (!leaving || pathname !== '/') return;
    setLeaving(false);
    logout();
  }, [leaving, pathname, logout]);

  const handleLogout = () => {
    setOpen(false);
    setLeaving(true);
    navigate('/');
  };

  const links = [{ to: '/studio', label: 'Studio' }, ...(user ? [{ to: '/library', label: 'Library' }] : [])];
  const quiet = dark ? 'text-white/80 hover:text-white' : 'text-soft hover:text-ink';
  const current = dark ? 'text-white' : 'text-ink';
  const button = 'btn min-h-0 px-4 py-2';

  return (
    <header className={`sticky top-0 z-40 border-b ${dark ? 'on-dark border-white/10 bg-leaf text-white' : 'border-line bg-white'}`}>
      <nav className="page flex h-16 items-center gap-8" aria-label="Main">
        <Logo />
        <div className="hidden flex-1 items-center gap-6 md:flex">
          {links.map(({ to, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `relative py-5 font-medium transition-colors ${isActive ? current : quiet}`}>
              {({ isActive }) => (
                <>
                  {label}
                  {isActive && <M.span layoutId="nav-mark" className="absolute inset-x-0 -bottom-px h-0.5 bg-petal" />}
                </>
              )}
            </NavLink>
          ))}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <span className={`max-w-[12rem] truncate ${dark ? 'text-white/80' : 'text-soft'}`}>{user.username}</span>
              <button type="button" onClick={handleLogout} className={`${button} ${quiet}`}>
                <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={`${button} ${quiet}`}>Log in</Link>
              <Link to="/signup" className={`${button} ${dark ? 'btn-bloom' : 'btn-primary'}`}>Sign up</Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="-mr-2 ml-auto flex h-11 w-11 items-center justify-center rounded-lg md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </nav>

      <AnimatePresence initial={false}>
        {open && (
          <M.div
            id="mobile-menu"
            className="overflow-hidden md:hidden"
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <div className={`page flex flex-col border-t py-3 ${dark ? 'border-white/10' : 'border-line'}`}>
              {links.map(({ to, label }) => (
                <NavLink key={to} to={to} className="py-3 text-lg font-medium">{label}</NavLink>
              ))}
              {user ? (
                <button type="button" onClick={handleLogout} className="flex items-center justify-between gap-4 py-3 text-left text-lg font-medium">
                  Log out <span className="truncate text-base font-normal opacity-75">{user.username}</span>
                </button>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-3 pb-2">
                  <Link to="/login" className={`btn border ${dark ? 'border-white/30' : 'border-line'}`}>Log in</Link>
                  <Link to="/signup" className={`btn ${dark ? 'btn-bloom' : 'btn-primary'}`}>Sign up</Link>
                </div>
              )}
            </div>
          </M.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
