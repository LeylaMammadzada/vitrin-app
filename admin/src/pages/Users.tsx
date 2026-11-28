import { useState } from 'react';
import { setBlocked, setBlogger, setVerifiedBadge, useDB } from '../data/api';
import { fmtDate } from '../lib';
import { Avatar, Badge, Button, PageHeader, ReasonDialog, Tabs, useAction } from '../components/ui';
import type { AdminUser } from '../data/types';

type F = 'all' | 'sellers' | 'bloggers' | 'blocked';

export function Users({ me }: { me: AdminUser }) {
  const db = useDB();
  const [f, setF] = useState<F>('all');
  const [q, setQ] = useState('');
  const [blocking, setBlocking] = useState<string | null>(null);
  const act = useAction();

  const match = (p: (typeof db.profiles)[number]) =>
    f === 'all' || (f === 'sellers' && p.is_seller) || (f === 'bloggers' && p.is_blogger) || (f === 'blocked' && !!p.blocked_at);
  const rows = db.profiles.filter(match).filter((p) => !q || (p.full_name + p.handle + p.phone).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="İstifadəçilər" sub="Blok, təsdiq nişanı və blogger statusu"
        right={<input className="search" placeholder="Ad, @handle, telefon…" value={q} onChange={(e) => setQ(e.target.value)} />} />
      <Tabs value={f} onChange={setF} items={[
        { id: 'all', label: 'Hamısı', count: db.profiles.length },
        { id: 'sellers', label: 'Satıcılar', count: db.profiles.filter((p) => p.is_seller).length },
        { id: 'bloggers', label: 'Bloggerlər', count: db.profiles.filter((p) => p.is_blogger).length },
        { id: 'blocked', label: 'Bloklanıb', count: db.profiles.filter((p) => p.blocked_at).length },
      ]} />

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>İstifadəçi</th><th>Status</th><th>Satış</th><th>Qeydiyyat</th><th aria-label="Əməliyyatlar" /></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className={p.blocked_at ? 'dim' : ''}>
                <td>
                  <div className="cell-user">
                    <Avatar name={p.full_name} />
                    <div>
                      <b>{p.full_name}</b>
                      <div className="muted small">@{p.handle} · {p.phone}</div>
                      {p.block_reason && <div className="error small">Blok: {p.block_reason}</div>}
                    </div>
                  </div>
                </td>
                <td>
                  <div className="badges">
                    {p.kyc_status === 'verified' && <Badge tone="success">✓ Təsdiqli</Badge>}
                    {p.kyc_status === 'pending' && <Badge tone="warning">KYC gözləyir</Badge>}
                    {p.kyc_status === 'rejected' && <Badge tone="danger">KYC rədd</Badge>}
                    {p.is_seller && <Badge>Satıcı</Badge>}
                    {p.is_blogger && <Badge tone="gold">Blogger{p.followers ? ` · ${(p.followers / 1000).toFixed(1)}K` : ''}</Badge>}
                  </div>
                </td>
                <td className="nowrap">{p.sales_count}{p.rating ? <span className="muted small"> · ★ {p.rating}</span> : null}</td>
                <td className="small muted">{fmtDate(p.created_at).slice(0, 10)}</td>
                <td>
                  <div className="actions tight">
                    <Button small variant="ghost" onClick={() => act(() => setBlogger(p.id, !p.is_blogger))}>{p.is_blogger ? 'Blogger −' : 'Blogger +'}</Button>
                    {me.role === 'admin' && (
                      <Button small variant="ghost" onClick={() => act(() => setVerifiedBadge(p.id, p.kyc_status !== 'verified'))}>{p.kyc_status === 'verified' ? 'Nişanı götür' : 'Nişan ver'}</Button>
                    )}
                    {p.blocked_at
                      ? <Button small onClick={() => act(() => setBlocked(p.id, false), 'Blok götürüldü')}>Bloku aç</Button>
                      : <Button small variant="danger" onClick={() => setBlocking(p.id)}>Blokla</Button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {blocking && (
        <ReasonDialog title="İstifadəçini blokla" confirmLabel="Blokla" danger
          presets={['Saxtakarlıq', 'Platformadan kənar ödəniş tələbi', 'Təhqir / təhdid', 'Saxta hesab']}
          message="İstifadəçi daxil ola bilməyəcək, aktiv elanları gizlənəcək. Açıq sifarişlər escrow-da qalır."
          onConfirm={(r) => setBlocked(blocking, true, r)} onClose={() => setBlocking(null)} />
      )}
    </>
  );
}
