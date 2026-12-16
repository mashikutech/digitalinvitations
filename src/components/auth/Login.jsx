import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { saveSession } from '../../utils/session';
import logoUrl from '../../assets/mashikutech logo.png';
import invitationUrl from '../../assets/login-invitation.svg';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { usePermissions } from '../../context/PermissionContext';
import 'react-toastify/dist/ReactToastify.css';
import { getFirstAllowedRoute } from "../../utils/PermissionRouteCheckHelper";
import api from "../../utils/api";

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { refreshPermissions } = usePermissions();

  useEffect(() => {
    document.title = "Login - eCards Event Management System";
  }, []);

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

  const fieldStyle = 'block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-100';

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-100 px-4 py-8 sm:px-8">
      <div className="grid w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 md:max-w-5xl md:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-[#18377f] md:block">
          <img src={invitationUrl} alt="" className="absolute inset-0 size-full object-cover" />
        </div>

        <section aria-labelledby="login-heading" className="flex items-center px-6 py-10 sm:px-10 md:min-h-[560px] lg:min-h-[600px] lg:px-16">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-9 flex items-center gap-3">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200">
                <img src={logoUrl} alt="" className="absolute -left-[29%] -top-[16%] w-[155%] max-w-none" />
              </span>
              <span className="text-lg font-semibold tracking-tight text-slate-900">MashikuTech <span className="text-blue-700">eCards</span></span>
            </div>
            <h1 id="login-heading" className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h1>
            <p className="mt-2 text-sm text-slate-600">Log in to manage your events and invitations.</p>

            <form onSubmit={onSubmit} aria-busy={loading} className="mt-8 space-y-5">
              {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              <div>
                <label htmlFor="email" className="text-sm font-medium text-slate-800">Email address</label>
                <input id="email" type="email" name="email" autoComplete="username" placeholder="you@example.com"
                  value={formData.email} onChange={onChange} className={fieldStyle + ' mt-2'} required />
              </div>
              <div>
                <label htmlFor="password" className="text-sm font-medium text-slate-800">Password</label>
                <div className="relative mt-2">
                  <input id="password" type={showPassword ? 'text' : 'password'} name="password"
                    autoComplete="current-password" placeholder="Enter your password" value={formData.password}
                    onChange={onChange} className={fieldStyle + ' pr-12'} required />
                  <button type="button" onClick={() => setShowPassword(value => !value)}
                    className="absolute inset-y-0 right-0 flex items-center rounded-lg px-4 text-slate-500 hover:text-blue-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                <div className="mt-3 text-right">
                  <Link to="/forgot-password" className="text-sm font-medium text-blue-700 hover:underline">Forgot password?</Link>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-70">
                {loading && <LoaderCircle className="animate-spin" size={18} />}
                {loading ? 'Logging in…' : 'Log in'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Login;
