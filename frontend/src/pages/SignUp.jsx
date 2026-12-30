import { LoaderCircle } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Field from '../components/ui/Field';
import Notice from '../components/ui/Notice';
import { useAuth } from '../lib/auth';
import { useAuthForm } from '../lib/useAuthForm';
import { validateSignup } from '../lib/validation';

const SignupPage = () => {
  const { user, signup } = useAuth();
  const { field, problem, busy, handleSubmit, linkState } = useAuthForm({
    initial: { username: '', email: '', password: '', confirmPassword: '' },
    validate: validateSignup,
    submit: ({ username, email, password }) => signup({ username: username.trim(), email: email.trim(), password })
  });

  if (user) return <Navigate to={linkState?.from || '/studio'} replace />;

  return (
    <AuthLayout
      title="Create your account"
      intro="Your courses and quiz results are saved to your library."
      footer={<>Already have an account? <Link to="/login" state={linkState} className="link">Log in</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {problem && <Notice tone="error">{problem}</Notice>}
        <Field label="Name" autoComplete="name" {...field('username')} />
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." {...field('password')} />
        <Field label="Confirm password" type="password" autoComplete="new-password" {...field('confirmPassword')} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy && <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {busy ? 'Creating account' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default SignupPage;
