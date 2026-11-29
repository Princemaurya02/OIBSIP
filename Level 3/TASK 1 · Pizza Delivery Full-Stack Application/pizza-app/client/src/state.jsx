import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext();
export const useApp = () => useContext(Ctx);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function Providers({ children }) {
  const [user, setUser] = useState(() => load('user', null));
  const [cart, setCart] = useState(() => load('cart', []));
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);

  const signIn = (token, u) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(u)); setUser(u); };
  const signOut = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); setCart([]); };
  const addToCart = (line) => setCart((c) => {
    const i = c.findIndex((x) => x.key === line.key);
    if (i < 0) return [...c, { ...line, qty: 1 }];
    const n = [...c]; n[i] = { ...n[i], qty: Math.min(10, n[i].qty + 1) }; return n;
  });
  const setQty = (key, qty) => setCart((c) => (qty < 1 ? c.filter((x) => x.key !== key) : c.map((x) => (x.key === key ? { ...x, qty: Math.min(10, qty) } : x))));

  return <Ctx.Provider value={{ user, signIn, signOut, cart, setCart, addToCart, setQty }}>{children}</Ctx.Provider>;
}
