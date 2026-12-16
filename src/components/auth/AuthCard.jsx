import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import logoUrl from '../../assets/mashikutech logo.png';
import invitationUrl from '../../assets/login-invitation.svg';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';

const fieldStyle = 'block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-100';


export function AuthField({ label, id, type = 'password', ...props }) {
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-800">{label}</label>
      <div className="relative mt-2">
        <input id={id} name={id} type={password && visible ? 'text' : type} required
          className={fieldStyle + (password ? ' pr-12' : '')} {...props} />
        {password && (
          <button type="button" onClick={() => setVisible(value => !value)}
            className="absolute inset-y-0 right-0 flex items-center rounded-lg px-4 text-slate-500 hover:text-blue-700"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}>
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
    </div>
  );
}

export function AuthSubmit({ loading, children }) {
  return (
    <button type="submit" disabled={loading}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-70">
      {loading && <LoaderCircle className="animate-spin" size={18} />}
      {children}
    </button>
  );
}

export default function AuthCard({ title, description, backToLogin, children }) {
  useEffect(() => {
    document.title = `${backToLogin ? title : 'Login'} - eCards Event Management System`;
  }, [title, backToLogin]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-100 px-4 py-8 sm:px-8">
      <div className="grid w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 md:max-w-5xl md:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-[#18377f] md:block">
          <img src={invitationUrl} alt="" className="absolute inset-0 size-full object-cover" />
        </div>

        <section aria-labelledby="auth-heading" className="flex min-w-0 items-center px-6 py-10 sm:px-10 md:min-h-[560px] lg:min-h-[600px] lg:px-16">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-9 flex items-center gap-3">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200">
                <img src={logoUrl} alt="" className="absolute -left-[29%] -top-[16%] w-[155%] max-w-none" />
              </span>
              <span className="text-lg font-semibold tracking-tight text-slate-900">MashikuTech <span className="text-blue-700">eCards</span></span>
            </div>
            <h1 id="auth-heading" className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-2 text-sm text-slate-600">{description}</p>

            {children}
            {backToLogin && (
              <div className="mt-6 text-center">
                <Link to="/login" className="text-sm font-medium text-blue-700 hover:underline">Back to login</Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
