import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { saveSession } from '../../utils/session';
import AuthCard, { AuthField, AuthSubmit } from './AuthCard';
import { toast } from 'react-toastify';
import { usePermissions } from '../../context/PermissionContext';
import 'react-toastify/dist/ReactToastify.css';
import { getFirstAllowedRoute } from "../../utils/PermissionRouteCheckHelper";
import api from "../../utils/api";

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { refreshPermissions } = usePermissions();

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/api/login', formData);

      saveSession(res.data);
      toast.success('Login successful! Redirecting...');

      //  Wait for permissions to be fetched
      const latestPermissions = await refreshPermissions();
      const route = getFirstAllowedRoute(latestPermissions);

      navigate(route || '/xx');
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Login failed';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Welcome back" description="Log in to manage your events and invitations.">
      <form onSubmit={onSubmit} aria-busy={loading} className="mt-8 space-y-5">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <AuthField id="email" label="Email address" type="email" autoComplete="username"
          placeholder="you@example.com" value={formData.email} onChange={onChange} />
        <div>
          <AuthField id="password" label="Password" autoComplete="current-password"
            placeholder="Enter your password" value={formData.password} onChange={onChange} />
          <div className="mt-3 text-right">
            <Link to="/forgot-password" className="text-sm font-medium text-blue-700 hover:underline">Forgot password?</Link>
          </div>
        </div>
        <AuthSubmit loading={loading}>{loading ? 'Logging in…' : 'Log in'}</AuthSubmit>
      </form>
    </AuthCard>
  );
};

export default Login;
