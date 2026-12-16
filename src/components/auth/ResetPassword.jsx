import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../utils/api';
import AuthCard, { AuthField, AuthSubmit } from './AuthCard';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const email = params.get('email');
  const token = params.get('token');
  const navigate = useNavigate();
  const [status, setStatus] = useState('checking');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token || !email) {
      toast.error('Invalid reset link. The token or email is missing.');
      navigate('/login', { replace: true });
      return;
    }
    const controller = new AbortController();
    api.get('/api/verify-reset-token', { params: { email, token }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setStatus(data.valid ? 'ready' : 'invalid');
      })
      .catch(error => {
        if (!controller.signal.aborted) setStatus(error.response?.status === 400 ? 'invalid' : 'error');
      });
    return () => controller.abort();
  }, [token, email, navigate]);

  useEffect(() => {
    if (status !== 'done') return;
    const timer = setTimeout(() => navigate('/login', { replace: true }), 2000);
    return () => clearTimeout(timer);
  }, [status, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await api.post('/api/reset-password', { email, token, newPassword });
      setStatus('done');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  }

  if (status === 'checking') {
    return (
      <AuthCard backToLogin title="Checking your link" description="Please wait while we verify your reset link.">
        <LoaderCircle className="mt-6 animate-spin text-blue-700" aria-hidden="true" />
      </AuthCard>
    );
  }

  if (status === 'invalid' || status === 'error') {
    return (
      <AuthCard backToLogin title={status === 'invalid' ? 'Invalid or expired link' : 'Could not verify link'}
        description="Try opening the link again or request a new one.">
        <Link to="/forgot-password" className="mt-8 block rounded-xl bg-blue-700 py-3 text-center font-semibold text-white hover:bg-blue-800">
          Request a new link
        </Link>
      </AuthCard>
    );
  }

  if (status === 'done') {
    return <AuthCard backToLogin title="Password updated" description="You’ll be redirected to log in with your new password." />;
  }

  return (
    <AuthCard backToLogin title="Reset your password" description="Choose a new password with at least 6 characters.">
      <form onSubmit={handleSubmit} aria-busy={loading} className="mt-8 space-y-5">
        <AuthField id="newPassword" label="New password" placeholder="Enter your new password"
          autoComplete="new-password" minLength={6} value={newPassword} onChange={event => setNewPassword(event.target.value)} />
        <AuthField id="confirmPassword" label="Confirm password" placeholder="Repeat your new password"
          autoComplete="new-password" minLength={6} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
        <AuthSubmit loading={loading}>{loading ? 'Resetting…' : 'Reset password'}</AuthSubmit>
      </form>
    </AuthCard>
  );
}
