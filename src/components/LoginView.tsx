import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { api, setAuthToken } from '../api';
import type { AdminUser } from '../types';

interface LoginViewProps {
  onSuccess: (admin: AdminUser) => void;
  onBackToSite: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSuccess, onBackToSite }) => {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envOverride, setEnvOverride] = useState(false);
  const [checking, setChecking] = useState(true);

  const [username, setUsername] = useState('admin');
  const [fullName, setFullName] = useState('Aarav Kulkarni');
  const [email, setEmail] = useState('admin@fitzone.in');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getAuthStatus()
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setEnvOverride(res.envOverrideActive);
      })
      .catch(() => setNeedsSetup(false))
      .finally(() => setChecking(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = needsSetup
        ? await api.setupAdmin({ username, full_name: fullName, email, password })
        : await api.login(username, password);
      setAuthToken(res.token);
      onSuccess(res.admin);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D12] text-slate-900 dark:text-[#F8FAFC] grid lg:grid-cols-12">
      <div className="relative hidden lg:flex lg:col-span-7 flex-col justify-between p-12 border-r border-slate-200 dark:border-[#232B3B] overflow-hidden bg-[#141821]">
        <img
          src="/src/assets/images/fitzone_login_backdrop_1796662445691.jpg"
          alt="FITZONE strength gym"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/65 to-[#0B0D12]/35" />

        <div className="relative z-10 flex items-center justify-between">
          <span className="font-display text-2xl font-bold tracking-[0.06em] text-white">
            <span className="text-orange-500">FIT</span>ZONE
          </span>
          <button
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Website
          </button>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-3">
            Administrator Operations Portal
          </p>
          <h1
            className="font-display text-4xl xl:text-5xl font-bold text-white leading-[1.12] mb-4"
            style={{ textWrap: 'balance' }}
          >
            Manage Members, Coaching, Billing &amp; SQL Analytics.
          </h1>
          <p className="text-[15px] text-slate-300 leading-relaxed max-w-lg">
            Sign in to access live MySQL-modeled club KPIs, Chart.js analytics, automated attendance triggers,
            and printable PDF reports.
          </p>
        </div>
      </div>

      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] rounded-2xl p-8 shadow-xl">
          <div className="lg:hidden flex items-center justify-between mb-6">
            <span className="font-display text-xl font-bold">
              <span className="text-orange-500">FIT</span>ZONE
            </span>
            <button onClick={onBackToSite} className="text-xs text-orange-500 font-medium cursor-pointer">
              Back to Site
            </button>
          </div>

          <h2 className="font-display text-2xl font-bold">
            {checking ? 'Checking Access...' : needsSetup ? 'Initialize Admin Account' : 'Admin Sign In'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8] mt-1.5 mb-6">
            {needsSetup
              ? 'Create your administrator password to secure the FITZONE workspace.'
              : envOverride
                ? 'Authenticate with the configured server admin passcode.'
                : 'Enter your FITZONE administrator credentials.'}
          </p>

          {!checking && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {needsSetup && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">Full Name</label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">Admin Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">
                  {needsSetup ? 'Username' : 'Username or Email'}
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">
                  {needsSetup ? 'Choose Password (min. 6 characters)' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={needsSetup ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={needsSetup ? 'Create password' : 'Enter password'}
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500 dark:text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm py-3 px-4 transition-opacity cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting ? 'Authenticating...' : needsSetup ? 'Create Admin & Enter Dashboard' : 'Sign In to Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
