import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const TEXT = {
  login: {
    title: 'Log in',
    question: 'New here?',
    linkText: 'Create an account',
    linkTo: '/signup',
  },
  signup: {
    title: 'Sign up',
    question: 'Already have an account?',
    linkText: 'Log in',
    linkTo: '/login',
  },
};

export default function AuthPage({ mode, onLogin }) {
  const isSignup = mode === 'signup';
  const text = TEXT[mode];
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      onLogin(await api(`/auth/${mode}`, { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="auth">
      <p className="brand">Sweety</p>
      <p className="muted">Blood Glucose Tracker</p>
      <form className="card stack" onSubmit={handleSubmit} noValidate>
        <h1>{text.title}</h1>
        {isSignup && (
          <label>
            Name
            <input name="name" autoComplete="name" value={form.name} onChange={handleChange} />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            aria-describedby={isSignup ? 'password-hint' : undefined}
            value={form.password}
            onChange={handleChange}
          />
        </label>
        {isSignup && <p id="password-hint" className="hint">At least 8 characters</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button" disabled={saving}>{text.title}</button>
      </form>
      <p>
        {text.question} <Link to={text.linkTo}>{text.linkText}</Link>
      </p>
    </main>
  );
}
