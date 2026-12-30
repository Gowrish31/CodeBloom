import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// State shared by the login and sign-up forms.
export function useAuthForm({ initial, validate, submit }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      if (errors[name]) setErrors({ ...errors, [name]: undefined });
    }
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const found = validate(values);
    setErrors(found);
    setProblem('');
    const [first] = Object.keys(found);
    if (first) {
      form.elements[first]?.focus();
      return;
    }
    setBusy(true);
    try {
      await submit(values);
      navigate(location.state?.from || '/studio', { replace: true });
    } catch (err) {
      setErrors(err.fields || {});
      setProblem(err.message);
      setBusy(false);
    }
  };

  return { field, problem, busy, handleSubmit, linkState: location.state };
}
