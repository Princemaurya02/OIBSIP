import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../state.jsx';

function useForm(action) {
  const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMsg(''); setLink(''); setBusy(true);
    try { await action(Object.fromEntries(new FormData(e.target)), setMsg, setLink); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return { submit, err, msg, busy, link };
}

function Card({ title, form, children, button }) {
  return (
    <main className="narrow auth-card">
      <h1>{title}</h1>
      <form onSubmit={form.submit}>
        {children}
        {form.err && <p className="err" role="alert">{form.err}</p>}
        {form.msg && <p className="ok" role="status">{form.msg}</p>}
        {form.link && <p className="ok"><a href={form.link}>Verify your email</a></p>}
        <button className="btn" disabled={form.busy}>{form.busy ? 'Please wait…' : button}</button>
      </form>
    </main>
  );
}
const Field = ({ label, ...p }) => <label>{label}<input required {...p} /></label>;

export function Register() {
  const form = useForm(async (v, ok, setLink) => {
    const r = await api('/auth/register', { method: 'POST', body: v });
    ok(r.message);
    if (r.verificationUrl) setLink(r.verificationUrl);
  });
  return (
    <Card title="Create your account" form={form} button="Create account">
      <Field label="Name" name="name" autoComplete="name" />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field label="Password (8+ characters)" name="password" type="password" minLength={8} autoComplete="new-password" />
      <p className="hint">Already have an account? <Link to="/login">Sign in or resend verification</Link></p>
    </Card>
  );
}

export function Login() {
  const { signIn } = useApp(); const nav = useNavigate(); const [q] = useSearchParams();
  const [email, setEmail] = useState('');
  const [resendMsg, setResendMsg] = useState('');
  const [verificationUrl, setVerificationUrl] = useState('');
  const form = useForm(async (v) => { const r = await api('/auth/login', { method: 'POST', body: v }); signIn(r.token, r.user); nav('/'); });
  const resendVerification = async () => {
    setResendMsg(''); setVerificationUrl('');
    if (!email.trim()) { setResendMsg('Enter your email address first'); return; }
    try {
      const r = await api('/auth/resend-verification', { method: 'POST', body: { email } });
      setResendMsg(r.message);
      setVerificationUrl(r.verificationUrl || '');
    } catch (x) {
      setResendMsg(x.message);
    }
  };
  return (
    <Card title="Sign in" form={form} button="Sign in">
      {q.get('verified') === '1' && <p className="ok">Email verified. You can sign in now.</p>}
      {q.get('verified') === '0' && <p className="err">That verification link is invalid or already used.</p>}
      <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" />
      <p className="hint"><Link to="/forgot-password">Forgot your password?</Link> · <Link to="/register">Create account</Link></p>
      <p className="hint"><button type="button" className="link" onClick={resendVerification}>Resend verification email</button></p>
      {resendMsg && <p className="hint" role="status">{resendMsg}</p>}
      {verificationUrl && <p className="ok"><a href={verificationUrl}>Verify your email</a></p>}
    </Card>
  );
}

// Not linked anywhere in the customer flow: staff open /admin/login directly.
export function AdminLogin() {
  const { signIn } = useApp(); const nav = useNavigate();
  const form = useForm(async (v) => { const r = await api('/auth/admin/login', { method: 'POST', body: v }); signIn(r.token, r.user); nav('/admin'); });
  return (
    <Card title="Kitchen sign in" form={form} button="Sign in">
      <Field label="Admin email" name="email" type="email" />
      <Field label="Password" name="password" type="password" />
    </Card>
  );
}

export function Forgot() {
  const form = useForm(async (v, ok) => { const r = await api('/auth/forgot-password', { method: 'POST', body: v }); ok(r.message); });
  return (
    <Card title="Reset your password" form={form} button="Email me a reset link">
      <Field label="Email" name="email" type="email" />
    </Card>
  );
}

export function Reset() {
  const { token } = useParams(); const nav = useNavigate();
  const form = useForm(async (v, ok) => { const r = await api(`/auth/reset-password/${token}`, { method: 'POST', body: v }); ok(r.message); setTimeout(() => nav('/login'), 1500); });
  return (
    <Card title="Choose a new password" form={form} button="Save password">
      <Field label="New password (8+ characters)" name="password" type="password" minLength={8} autoComplete="new-password" />
    </Card>
  );
}
