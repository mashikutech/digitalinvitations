import { useState } from 'react';
import { toast } from 'react-toastify';
import api from '../../utils/api';
import AuthCard, { AuthField, AuthSubmit } from './AuthCard';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      await api.post('/api/request-reset', { email });
      setSent(true);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not send the reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard backToLogin title={sent ? 'Check your inbox' : 'Forgot your password?'}
      description={sent ? 'Follow the link in the email to reset your password.' : 'Enter your account email to receive a password reset link.'}>
      {sent ? (
        <p role="status" className="mt-6 rounded-xl bg-teal-50 p-4 text-sm text-teal-900 [overflow-wrap:anywhere]">
          If an account exists for <strong>{email}</strong>, a reset link is on its way.
        </p>
      ) : (
        <form onSubmit={handleSubmit} aria-busy={loading} className="mt-8 space-y-5">
          <AuthField id="email" label="Email address" type="email" autoComplete="email"
            pattern={String.raw`\S+@\S+\.\S+`} placeholder="you@example.com" value={email}
            readOnly={loading} onChange={event => setEmail(event.target.value)} />
          <AuthSubmit loading={loading}>{loading ? 'Sending…' : 'Send reset link'}</AuthSubmit>
        </form>
      )}
    </AuthCard>
  );
}
