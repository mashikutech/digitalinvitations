import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CircleCheck, Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react';
import Layout from '../layout/Layout';
import api from '../../utils/api';

const emptyAccount = {
  firstname: '', lastname: '', email: '', phone: '', password: '', confirmPassword: '',
};

const sections = [
  {
    title: 'Contact details',
    icon: <UserRound size={18} aria-hidden="true" />,
    fields: [
      { name: 'firstname', label: 'First name', autoComplete: 'given-name', maxLength: 50 },
      { name: 'lastname', label: 'Last name', autoComplete: 'family-name', maxLength: 50 },
      { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email', placeholder: 'name@example.com' },
      { name: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel-national', maxLength: 10, placeholder: '06XXXXXXXX or 07XXXXXXXX' },
    ],
  },
  {
    title: 'Account security',
    icon: <LockKeyhole size={18} aria-hidden="true" />,
    fields: [
      { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', maxLength: 100, hint: 'Use 8 to 100 characters.' },
      { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password', maxLength: 100 },
    ],
  },
];

export default function Register() {
  const [formData, setFormData] = useState(emptyAccount);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState({});
  const [registeredEmail, setRegisteredEmail] = useState('');

  useEffect(() => {
    document.title = 'Register - eCards';
  }, []);

  function onChange(e) {
    const { name, value } = e.target;
    let next = value;
    if (name === 'firstname' || name === 'lastname') next = value.replace(/[^a-zA-Z\s]/g, '');
    if (name === 'phone') next = value.replace(/\D/g, '');
    setFormData(prev => ({ ...prev, [name]: next }));
    setRegisteredEmail('');
    setErrors(prev => ({ ...prev, [name]: '', api: '' }));
  }

  const validateForm = () => {
    const newErrors = {};

    // First Name validation
    if (!formData.firstname.trim()) {
      newErrors.firstname = 'First name is required';
    } else if (!/^[a-zA-Z\s]+$/.test(formData.firstname)) {
      newErrors.firstname = 'First name can only contain letters and spaces';
    } else if (formData.firstname.trim().length < 2) {
      newErrors.firstname = 'First name must be at least 2 characters';
    } else if (formData.firstname.trim().length > 50) {
      newErrors.firstname = 'First name cannot exceed 50 characters';
    }

    // Last Name validation
    if (!formData.lastname.trim()) {
      newErrors.lastname = 'Last name is required';
    } else if (!/^[a-zA-Z\s]+$/.test(formData.lastname)) {
      newErrors.lastname = 'Last name can only contain letters and spaces';
    } else if (formData.lastname.trim().length < 2) {
      newErrors.lastname = 'Last name must be at least 2 characters';
    } else if (formData.lastname.trim().length > 50) {
      newErrors.lastname = 'Last name cannot exceed 50 characters';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    // Phone validation
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else {
      // Check if it starts with 06 or 07 and has exactly 10 digits
      const phoneRegex = /^(06|07)\d{8}$/;
      if (!phoneRegex.test(formData.phone)) {
        newErrors.phone = 'Enter 10 digits starting with 06 or 07.';
      }
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (formData.password.length > 100) {
      newErrors.password = 'Password cannot exceed 100 characters';
    }

    // Confirm Password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  async function onSubmit(e) {
    e.preventDefault();
    if (loading) return;
    if (!validateForm()) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }

    setLoading(true);
    const { firstname, lastname, email, phone, password } = formData;
    try {
      await api.post('/api/register', { firstname, lastname, email, phone, password });
      setRegisteredEmail(email);
      setFormData(emptyAccount);
      setVisible({});
    } catch (err) {
      setErrors({ api: err.response?.data?.message || 'Registration failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-4xl py-3 text-slate-900 sm:py-6">
        <Link to="/owners" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700">
          <ArrowLeft size={17} /> Back to owners
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Create account</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">All fields are required. The new account holder will receive a verification email.</p>
        {registeredEmail && (
          <p role="status" className="mb-5 flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm text-teal-800 [overflow-wrap:anywhere]">
            <CircleCheck size={18} className="shrink-0" /> Account created. Verification email sent to {registeredEmail}.
          </p>
        )}
        <form onSubmit={onSubmit} noValidate aria-busy={loading} className="space-y-5">
          {sections.map(({ title, icon, fields }) => (
            <fieldset key={title} disabled={loading} className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <legend className="sr-only">{title}</legend>
              <h2 className="mb-5 flex items-center gap-2 font-semibold">
                <span className="text-blue-600">{icon}</span>{title}
              </h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {fields.map(({ name, label, type = 'text', hint, ...props }) => (
                  <div key={name} className="min-w-0">
                    <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
                    <div className="relative">
                      <input {...props} required id={name} name={name} type={visible[name] ? 'text' : type}
                        value={formData[name]} onChange={onChange} aria-invalid={!!errors[name]}
                        aria-describedby={errors[name] || hint ? name + '-help' : undefined}
                        className={`block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 aria-invalid:border-rose-500 ${type === 'password' ? 'pr-12' : ''}`} />
                      {type === 'password' && (
                        <button type="button" aria-label={`${visible[name] ? 'Hide' : 'Show'} ${name === 'password' ? 'password' : 'password confirmation'}`}
                          aria-controls={name} onClick={() => setVisible(prev => ({ ...prev, [name]: !prev[name] }))}
                          className="absolute inset-y-0 right-0 rounded-lg px-3 text-slate-500 hover:text-slate-900">
                          {visible[name] ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      )}
                    </div>
                    {(errors[name] || hint) && (
                      <p id={name + '-help'} className={`mt-1.5 text-xs ${errors[name] ? 'text-rose-700' : 'text-slate-500'}`}>
                        {errors[name] || hint}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          {errors.api && <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">{errors.api}</p>}
          <div className="flex justify-end border-t border-slate-200 pt-5">
            <button type="submit" disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 sm:w-auto">
              {loading && <LoaderCircle size={16} className="animate-spin" />}
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
