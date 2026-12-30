import { LoaderCircle } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Field from '../components/ui/Field';
import Notice from '../components/ui/Notice';
import { useAuth } from '../lib/auth';
import { useAuthForm } from '../lib/useAuthForm';
import { validateLogin } from '../lib/validation';

const LoginPage = () => {
  const { user, login, expired } = useAuth();
  const { field, problem, busy, handleSubmit, linkState } = useAuthForm({
    initial: { email: '', password: '' },
    validate: validateLogin,
    submit: ({ email, password }) => login({ email: email.trim(), password })
  });

  if (user) return <Navigate to={linkState?.from || '/studio'} replace />;

  return (
    <AuthLayout
      title="Welcome back"
      intro="Log in to pick up your courses where you left them."
      footer={<>New to CodeBloom? <Link to="/signup" state={linkState} className="link">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {problem && <Notice tone="error">{problem}</Notice>}
        {!problem && expired && <Notice>Your session ended. Please log in again.</Notice>}
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...field('password')} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy && <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {busy ? 'Logging in' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
