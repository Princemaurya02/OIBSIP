import { useEffect } from 'react';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token && !path.startsWith('/auth/')) {
    const admin = location.pathname.startsWith('/admin');
    localStorage.removeItem('token'); localStorage.removeItem('user');
    location.href = admin ? '/admin/login' : '/login';
  }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Real-time updates by polling: runs fn now and every `ms` milliseconds
export function usePoll(fn, ms, deps = []) {
  useEffect(() => {
    const run = () => fn().catch(() => {});
    run();
    const t = setInterval(run, ms);
    return () => clearInterval(t);
  }, deps); // eslint-disable-line
}

export const inr = (n) => '₹' + n.toLocaleString('en-IN');
