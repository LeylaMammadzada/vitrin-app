import { useEffect, useState } from 'react';
import { useDB } from '../data/api';
import { LIVE, sb } from '../data/supabase';
import { COMMISSION_PCT } from '../data/mock';
import { azn, timeAgo } from '../lib';
import { PageHeader } from '../components/ui';
import type { Page } from '../App';

export function Dashboard({ go }: { go: (p: Page) => void }) {
  const db = useDB();
  const stats = db.dailyStats;
  const gmv14 = stats.reduce((a, s) => a + s.gmv, 0);
  const orders14 = stats.reduce((a, s) => a + s.orders, 0);
  const escrowHeld = db.orders.filter((o) => ['paid_escrow', 'shipped', 'delivered', 'disputed'].includes(o.status)).reduce((a, o) => a + o.amount, 0);
  const commissionEarned = db.orders.filter((o) => o.status === 'completed').reduce((a, o) => a + o.commission, 0);
  const verifiedSellers = db.profiles.filter((p) => p.kyc_status === 'verified' && p.is_seller && !p.blocked_at).length;

  const queues: { label: string; count: number; page: Page; urgent?: boolean }[] = [
    { label: 'KYC gözləyir', count: db.kyc.filter((k) => k.status === 'pending').length, page: 'kyc' },
    { label: 'Elan moderasiyası', count: db.listings.filter((l) => l.moderation === 'pending').length, page: 'listings' },
    { label: 'Açıq mübahisələr', count: db.disputes.filter((d) => d.status === 'open').length, page: 'orders', urgent: true },
    { label: 'IMEI problemi', count: db.imei.filter((i) => i.result !== 'clean' && !i.admin_decision).length, page: 'imei' },
    { label: 'Açıq şikayətlər', count: db.reports.filter((r) => r.status === 'open').length, page: 'reports' },
  ];

  const max = Math.max(1, ...stats.map((s) => s.orders));

  return (
    <>
      <PageHeader title="Statistika" sub="Son 14 gün · Bakı" />

      <section className="kpis">
        <Kpi label="Dövriyyə (GMV)" value={azn(gmv14)} delta={LIVE ? undefined : '+24%'} />
        <Kpi label="Sifarişlər" value={String(orders14)} delta={LIVE ? undefined : '+18%'} />
        <Kpi label="Escrow-da saxlanılan" value={azn(escrowHeld)} hint="Bank hesabında" />
        <Kpi label="Komissiya gəliri" value={azn(commissionEarned)} hint={`${COMMISSION_PCT}% · tamamlanmış sifarişlər`} />
        <Kpi label="Təsdiqlənmiş satıcı" value={String(verifiedSellers)} hint={`${db.profiles.length} istifadəçidən`} />
      </section>

      <section className="grid-2">
        <div className="card">
          <h3>Növbələr</h3>
          <ul className="queue-list">
            {queues.map((q) => (
              <li key={q.label}>
                <button onClick={() => go(q.page)}>
                  <span>{q.label}</span>
                  <span className={q.count === 0 ? 'qcount zero' : q.urgent ? 'qcount urgent' : 'qcount'}>{q.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>Gündəlik sifarişlər</h3>
          <svg className="bars" viewBox={`0 0 ${stats.length * 24} 120`} role="img" aria-label="Son 14 günün sifariş sayı">
            {stats.map((s, i) => {
              const h = (s.orders / max) * 96;
              return (
                <g key={s.date}>
                  <rect x={i * 24 + 4} y={104 - h} width={16} height={h} rx={3} className={i === stats.length - 1 ? 'bar today' : 'bar'}>
                    <title>{`${s.date}: ${s.orders} sifariş, ${azn(s.gmv)}`}</title>
                  </rect>
                  {i % 3 === 1 && <text x={i * 24 + 12} y={118} textAnchor="middle" className="bar-label">{s.date.slice(8)}.{s.date.slice(5, 7)}</text>}
                </g>
              );
            })}
          </svg>
          <p className="muted small">Bu gün: {stats.at(-1)?.orders ?? 0} sifariş</p>
        </div>
      </section>

      <Funnel />

      <section className="card">
        <h3>Son admin əməliyyatları</h3>
        <ul className="audit-mini">
          {db.audit.slice(0, 5).map((a) => (
            <li key={a.id}><b>{a.action}</b> · {a.target} <span className="muted">— {a.admin_name}, {timeAgo(a.at)}</span></li>
          ))}
        </ul>
        <button className="link" onClick={() => go('audit')}>Bütün jurnal →</button>
      </section>
    </>
  );
}

function Kpi({ label, value, delta, hint }: { label: string; value: string; delta?: string; hint?: string }) {
  return (
    <div className="card kpi">
      <span className="muted small">{label}</span>
      <strong>{value}</strong>
      {delta && <span className="delta">{delta} əvvəlki 14 günə görə</span>}
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

const FUNNEL: { step: string; label: string }[] = [
  { step: 'app_open', label: 'Tətbiqi açdı' },
  { step: 'signed_in', label: 'Daxil oldu' },
  { step: 'kyc_started', label: 'KYC başladı' },
  { step: 'listing_published', label: 'Elan dərc etdi' },
  { step: 'listing_viewed', label: 'Elana baxdı' },
  { step: 'checkout_started', label: 'Ödənişə keçdi' },
  { step: 'order_completed', label: 'Sifarişi qəbul etdi' },
];
const DEMO_FUNNEL: Record<string, number> = {
  app_open: 1840, signed_in: 920, kyc_started: 140, listing_published: 96, listing_viewed: 1310, checkout_started: 88, order_completed: 61,
};

/** Analitika: son 30 gün, hər addımda unikal istifadəçi (admin_funnel RPC) */
function Funnel() {
  const [rows, setRows] = useState<Record<string, number> | null>(LIVE ? null : DEMO_FUNNEL);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!LIVE) return;
    sb().rpc('admin_funnel', { p_days: 30 }).then(({ data, error }) => {
      if (error) { setErr(error.message.includes('admin_funnel') ? 'Analitika miqrasiyası (20261129110000) hələ işlədilməyib' : error.message); return; }
      setRows(Object.fromEntries(((data ?? []) as { step: string; users: number }[]).map((r) => [r.step, Number(r.users)])));
    });
  }, []);
  const top = Math.max(1, ...Object.values(rows ?? {}));
  return (
    <section className="card">
      <h3>Funnel · son 30 gün</h3>
      {err ? <p className="muted small">{err}</p> : !rows ? <p className="muted small">Yüklənir…</p> : (
        <ul className="audit-mini">
          {FUNNEL.map((f) => {
            const n = rows[f.step] ?? 0;
            return (
              <li key={f.step} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 170 }}>{f.label}</span>
                <span style={{ flex: 1, height: 8, borderRadius: 4, background: 'var(--line, #e7e2da)', overflow: 'hidden' }}>
                  <span style={{ display: 'block', height: '100%', width: `${(n / top) * 100}%`, background: 'var(--accent, #0e5e4e)' }} />
                </span>
                <b style={{ width: 56, textAlign: 'right' }}>{n}</b>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
