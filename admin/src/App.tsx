import { useEffect, useState } from 'react';
import { loadAll, setSession, useDB } from './data/api';
import { Enroll, signInWithPassword, signOut, verifyTotp } from './data/auth';
import { LIVE } from './data/supabase';
import type { AdminUser } from './data/types';
import { Button } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import { Kyc } from './pages/Kyc';
import { Listings } from './pages/Listings';
import { Users } from './pages/Users';
import { Orders } from './pages/Orders';
import { Audit, Categories, Imei, Reports } from './pages/Misc';

export type Page = 'dashboard' | 'kyc' | 'listings' | 'users' | 'orders' | 'imei' | 'reports' | 'categories' | 'audit';

const NAV: { id: Page; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Statistika', icon: '◔' },
  { id: 'kyc', label: 'KYC təsdiqi', icon: '🪪' },
  { id: 'listings', label: 'Elanlar', icon: '▦' },
  { id: 'users', label: 'İstifadəçilər', icon: '☺' },
  { id: 'orders', label: 'Sifariş və escrow', icon: '₼' },
  { id: 'imei', label: 'IMEI yoxlama', icon: '⌁' },
  { id: 'reports', label: 'Şikayətlər', icon: '⚑' },
  { id: 'categories', label: 'Kateqoriyalar', icon: '☰' },
  { id: 'audit', label: 'Audit jurnalı', icon: '⎙' },
];

/** Data yüklənmədisə, ağ/qara ekran əvəzinə səbəbi göstər (məs. miqrasiya işlədilməyib, 2FA sessiyası bitib). */
let loadError: string | null = null;
const loadErrorListeners = new Set<() => void>();
function reportLoadError(e: unknown) {
  console.error(e);
  loadError = e instanceof Error ? e.message : String(e);
  loadErrorListeners.forEach((l) => l());
}
function useLoadError() {
  const [, force] = useState(0);
  useEffect(() => { const l = () => force((n) => n + 1); loadErrorListeners.add(l); return () => { loadErrorListeners.delete(l); }; }, []);
  return loadError;
}

const IDLE_LIMIT_MS = 30 * 60_000;

export default function App() {
  const [me, setMe] = useState<AdminUser | null>(null);
  const logout = () => { setSession(null); setMe(null); signOut(); };

  // 30 dəqiqə hərəkətsizlikdən sonra avtomatik çıxış
  useEffect(() => {
    if (!me) return;
    let t = setTimeout(logout, IDLE_LIMIT_MS);
    const reset = () => { clearTimeout(t); t = setTimeout(logout, IDLE_LIMIT_MS); };
    ['mousedown', 'keydown', 'touchstart'].forEach((e) => window.addEventListener(e, reset));
    return () => { clearTimeout(t); ['mousedown', 'keydown', 'touchstart'].forEach((e) => window.removeEventListener(e, reset)); };
  }, [me]);

  if (!me) return <Login onDone={(u) => { setSession(u); setMe(u); if (LIVE) loadAll().catch(reportLoadError); }} />;
  return <Shell me={me} onLogout={logout} />;
}

function Shell({ me, onLogout }: { me: AdminUser; onLogout: () => void }) {
  const db = useDB();
  const loadErr = useLoadError();
  const [page, setPage] = useState<Page>(() => (location.hash.slice(1) as Page) || 'dashboard');
  const [menu, setMenu] = useState(false);
  const go = (p: Page) => { setPage(p); setMenu(false); try { history.replaceState(null, '', '#' + p); } catch { /* sandbox */ } window.scrollTo(0, 0); };

  const counts: Partial<Record<Page, number>> = {
    kyc: db.kyc.filter((k) => k.status === 'pending').length,
    listings: db.listings.filter((l) => l.moderation === 'pending').length,
    orders: db.disputes.filter((d) => d.status === 'open').length,
    imei: db.imei.filter((i) => i.result !== 'clean' && !i.admin_decision).length,
    reports: db.reports.filter((r) => r.status === 'open').length,
  };

  return (
    <div className="shell">
      <aside className={menu ? 'side open' : 'side'}>
        <div className="brand"><span className="logo">V</span> Vitrin <span className="brand-tag">Admin</span></div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={page === n.id ? 'nav active' : 'nav'} onClick={() => go(n.id)}>
              <span className="nav-icon" aria-hidden>{n.icon}</span>{n.label}
              {!!counts[n.id] && <span className="nav-count">{counts[n.id]}</span>}
            </button>
          ))}
        </nav>
        <div className="me">
          <div><b>{me.full_name}</b><div className="small muted">{me.role === 'admin' ? 'Admin' : 'Moderator'} · 2FA ✓</div></div>
          <button className="link" onClick={onLogout}>Çıxış</button>
        </div>
      </aside>
      {menu && <div className="side-backdrop" onClick={() => setMenu(false)} />}

      <main className="main">
        <div className="topbar">
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Menyu">☰</button>
          <span className="brand"><span className="logo">V</span> Admin</span>
        </div>
        {loadErr && <div className="demo-banner">Data yüklənmədi: {loadErr}. <button className="link" onClick={() => { loadError = null; loadAll().catch(reportLoadError); }}>Yenidən yoxla</button></div>}
        {LIVE ? null : <div className="demo-banner">Demo rejimi: mock data, dəyişikliklər səhifə yenilənəndə sıfırlanır.</div>}
        {page === 'dashboard' && <Dashboard go={go} />}
        {page === 'kyc' && <Kyc />}
        {page === 'listings' && <Listings />}
        {page === 'users' && <Users me={me} />}
        {page === 'orders' && <Orders me={me} />}
        {page === 'imei' && <Imei />}
        {page === 'reports' && <Reports />}
        {page === 'categories' && <Categories me={me} />}
        {page === 'audit' && <Audit />}
      </main>
    </div>
  );
}

function Login({ onDone }: { onDone: (u: AdminUser) => void }) {
  const [step, setStep] = useState<'password' | 'totp'>('password');
  const [email, setEmail] = useState(LIVE ? '' : 'admin@vitrin.az');
  const [enroll, setEnroll] = useState<Enroll | null>(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<AdminUser | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await signInWithPassword(email, password);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setPending(r.pending); setEnroll(r.enroll ?? null); setStep('totp');
  };
  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const ok = await verifyTotp(code);
    setBusy(false);
    if (!ok) return setErr('Kod yanlışdır');
    onDone(pending!);
  };

  return (
    <div className="login">
      <div className="login-card">
        <div className="brand big"><span className="logo">V</span> Vitrin <span className="brand-tag">Admin</span></div>
        {step === 'password' ? (
          <form onSubmit={submitPassword}>
            <h1>Daxil ol</h1>
            <p className="muted small">Yalnız Vitrin komandası üçün. Mobil tətbiq hesabı ilə daxil olmaq mümkün deyil.</p>
            <label className="field"><span>E-poçt</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
            <label className="field"><span>Parol</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required autoFocus /></label>
            {err && <p className="error">{err}</p>}
            <Button variant="primary" disabled={busy}>{busy ? 'Yoxlanılır…' : 'Davam et'}</Button>
          </form>
        ) : (
          <form onSubmit={submitCode}>
            <h1>İki addımlı təsdiq</h1>
            {enroll ? (
              <div className="small">
                <p className="muted">İlk giriş: Google Authenticator (və ya 1Password) ilə bu QR-i skan edin, sonra 6 rəqəmli kodu yazın.</p>
                <img src={enroll.qr} alt="2FA QR kodu" width={180} height={180} style={{ background: '#fff', padding: 8, borderRadius: 8 }} />
                <p className="muted">QR açılmırsa açar: <code>{enroll.secret}</code></p>
              </div>
            ) : (
              <p className="muted small">Authenticator tətbiqindəki 6 rəqəmli kodu yazın ({pending?.email}).</p>
            )}
            <label className="field"><span>Kod</span>
              <input className="otp" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus autoComplete="one-time-code" />
            </label>
            {err && <p className="error">{err}</p>}
            <Button variant="primary" disabled={busy || code.length !== 6}>{busy ? 'Yoxlanılır…' : 'Təsdiqlə'}</Button>
            <button type="button" className="link" onClick={() => { setStep('password'); setCode(''); setErr(''); }}>← Geri</button>
          </form>
        )}
        {!LIVE && (
          <div className="demo-hint small">
            <b>Demo hesablar</b> (parol <code>vitrin2026</code>, 2FA kodu <code>123456</code>):<br />
            admin@vitrin.az: tam icazə · moderator@vitrin.az: pul və kateqoriya əməliyyatları bağlıdır
          </div>
        )}
      </div>
    </div>
  );
}
