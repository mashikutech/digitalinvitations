import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoaderCircle, Plus, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import Layout from '../layout/Layout';
import api from '../../utils/api';

const nameOf = owner => [owner.firstName, owner.lastName].filter(Boolean).join(' ');

export default function Owners() {
  const [owners, setOwners] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    document.title = 'Owners - eCards';
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([api.get('/api/owners', options), api.get('/api/admin/subscriptions', options)])
      .then(([accounts, billing]) => {
        const byTenant = new Map(billing.data.subscriptions.map(row => [row.tenantId, row]));
        setOwners(accounts.data.owners.map(owner => ({ ...owner, subscription: byTenant.get(owner.id) })));
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load owners.');
      });
    return () => controller.abort();
  }, [retry]);

  async function changeStatus(owner) {
    const disable = owner.status === 'Active';
    const action = disable ? 'Disable' : 'Enable';
    if (!window.confirm(`${action} access for ${nameOf(owner)} (${owner.email})?`)) return;
    setPending(owner.id);
    try {
      const { data } = await api.patch(`/api/owners/${owner.id}/status`, {
        status: disable ? 'Suspended' : 'Active',
      });
      setOwners(current => current.map(row => row.id === owner.id ? { ...row, status: data.status } : row));
      toast.success(`Account ${disable ? 'disabled' : 'enabled'}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update access.');
    } finally {
      setPending(null);
    }
  }

  const search = query.trim().toLowerCase();
  const matches = (owners || []).filter(owner =>
    [nameOf(owner), owner.email, owner.phoneNumber].some(value => String(value || '').toLowerCase().includes(search))
  );
  const active = matches.filter(owner => owner.status === 'Active');
  const groups = { All: matches, Active: active, Inactive: matches.filter(owner => owner.status !== 'Active') };
  const visible = groups[filter];

  return (
    <Layout>
      <div className="mx-auto max-w-6xl py-3 text-slate-900 sm:py-6">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Owners</h1>
            <p className="mt-1 text-sm text-slate-600">Manage access for registered event owners. Staff accounts are managed separately.</p>
          </div>
          <Link to="/admin/subscriptions" className="text-sm font-medium text-blue-700 hover:underline">View subscriptions</Link>
          <Link to="/newcontract" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
            <Plus size={17} /> Register owner
          </Link>
        </header>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:px-6">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Account status">
              {Object.entries(groups).map(([label, rows]) => (
                <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}
                  className="rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 aria-pressed:bg-blue-600 aria-pressed:text-white">
                  {label} {owners && rows.length}
                </button>
              ))}
            </div>
            <label className="relative w-full sm:max-w-xs">
              <Search size={16} aria-hidden="true" className="absolute left-3 top-3 text-slate-400" />
              <input type="search" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search by name, email or phone" aria-label="Search owners"
                className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
          </div>
          {error ? (
            <p role="alert" className="p-6 text-sm text-rose-800">{error}
              <button className="ml-2 underline" onClick={() => { setError(''); setRetry(retry + 1); }}>Retry</button>
            </p>
          ) : !owners ? <p role="status" className="p-10 text-center text-sm">Loading owners…</p>
            : !visible.length ? <p className="p-10 text-center text-sm text-slate-500">{owners.length ? 'No matching owners.' : 'No owners registered yet.'}</p>
            : (
              <div className="overflow-x-auto">
                <table aria-label="Registered owners" className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 sm:px-6">Owner</th>
                      <th className="hidden px-3 py-3 lg:table-cell">Phone number</th>
                      <th className="hidden px-3 py-3 lg:table-cell">Email</th>
                      <th className="px-2 py-3">Account</th>
                      <th className="px-3 py-3">Subscription</th>
                      <th className="px-3 py-3 text-right sm:px-6">Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visible.map(owner => {
                      const enabled = owner.status === 'Active';
                      const action = enabled ? 'Disable' : 'Enable';
                      return (
                        <tr key={owner.id} className="hover:bg-slate-50">
                          <td className="min-w-28 px-4 py-4 font-medium [overflow-wrap:anywhere] sm:px-6">
                            {nameOf(owner)}
                            <div className="mt-1 text-xs font-normal text-slate-600 lg:hidden">{owner.phoneNumber}<br />{owner.email}</div>
                          </td>
                          <td className="hidden px-3 py-4 lg:table-cell">{owner.phoneNumber}</td>
                          <td className="hidden px-3 py-4 [overflow-wrap:anywhere] lg:table-cell">{owner.email}</td>
                          <td className="px-2 py-4">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${enabled ? 'bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-700'}`}>
                              {enabled ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-4">
                            {owner.subscription?.status || 'Unpaid'}
                            {owner.subscription?.endDate && (
                              <div className="text-xs text-slate-500">
                                {new Date(owner.subscription.endDate).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'Africa/Dar_es_Salaam' })}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-4 text-right sm:px-6">
                            <button disabled={pending !== null} aria-label={`${action} ${nameOf(owner)}`} onClick={() => changeStatus(owner)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50 ${enabled ? 'border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700' : 'border-blue-200 text-blue-700 hover:bg-blue-50'}`}>
                              {pending === owner.id && <LoaderCircle size={14} className="animate-spin" />}{action}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
        </section>
      </div>
    </Layout>
  );
}
