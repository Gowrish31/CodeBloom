import Bloom from './ui/Bloom';
import Logo from './ui/Logo';

// Shared frame of the login and sign-up pages.
const AuthLayout = ({ title, intro, children, footer }) => (
  <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <aside className="on-dark relative hidden overflow-hidden bg-leaf p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <Logo className="relative" />
      <Bloom className="absolute -right-40 top-1/2 h-[38rem] w-[38rem] -translate-y-1/2" />
      <p className="relative max-w-[15rem] font-display text-3xl font-semibold leading-tight">
        Every correct answer opens a petal.
      </p>
    </aside>
    <div className="flex flex-col px-5 py-6 sm:px-8">
      <Logo className="lg:hidden" />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <h1 className="text-4xl">{title}</h1>
        <p className="mt-2 text-lg text-soft">{intro}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-8 text-soft">{footer}</p>
      </div>
    </div>
  </div>
);

export default AuthLayout;
