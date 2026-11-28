import { useState } from 'react';
import { moderateListing, useDB } from '../data/api';
import { azn, timeAgo } from '../lib';
import { Badge, Button, Empty, PageHeader, ReasonDialog, Tabs, Thumb, useAction } from '../components/ui';
import type { ModerationStatus } from '../data/types';

const REMOVE_PRESETS = ['Saxta / replika məhsul', 'Qadağan olunmuş məhsul', 'Oğurluq şübhəsi (IMEI)', 'Yanlış kateqoriya', 'Spam / təkrar elan'];
const COND: Record<string, string> = { new: 'Yeni', like_new: 'Yeni kimi', good: 'Yaxşı', fair: 'Orta' };

export function Listings() {
  const db = useDB();
  const [tab, setTab] = useState<ModerationStatus>('pending');
  const [q, setQ] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const act = useAction();

  const count = (m: ModerationStatus) => db.listings.filter((l) => l.moderation === m).length;
  const rows = db.listings
    .filter((l) => l.moderation === tab)
    .filter((l) => !q || (l.title + l.brand).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.flags.length - a.flags.length);

  return (
    <>
      <PageHeader title="Elan moderasiyası" sub="Avtomatik siqnalı olan elanlar yuxarıdadır."
        right={<input className="search" placeholder="Başlıq və ya brend…" value={q} onChange={(e) => setQ(e.target.value)} />} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'pending', label: 'Yoxlanılmalı', count: count('pending') },
        { id: 'approved', label: 'Təsdiqlənib', count: count('approved') },
        { id: 'removed', label: 'Silinib', count: count('removed') },
      ]} />

      {rows.length === 0 ? <Empty>Bu bölmədə elan yoxdur</Empty> : (
        <div className="cards">
          {rows.map((l) => {
            const seller = db.profiles.find((p) => p.id === l.seller_id)!;
            return (
              <article key={l.id} className="card listing">
                <div className="listing-top">
                  <Thumb hue={l.photo_hue} label={l.brand ?? l.title} />
                  <div className="row-main">
                    <b>{l.title}</b>
                    <span className="muted small">{l.subcategory} · {COND[l.condition]} · {timeAgo(l.created_at)}</span>
                    <span className="price">{azn(l.price)}</span>
                  </div>
                </div>
                <p className="small">
                  Satıcı: <b>@{seller.handle}</b>{' '}
                  {seller.kyc_status === 'verified' && <Badge tone="success">✓ Təsdiqli</Badge>}{' '}
                  {seller.blocked_at && <Badge tone="danger">Bloklanıb</Badge>}
                </p>
                {l.imei && <p className="small muted mono">IMEI {l.imei}</p>}
                {l.flags.length > 0 && (
                  <ul className="flags">{l.flags.map((f) => <li key={f}>⚠ {f}</li>)}</ul>
                )}
                {l.removal_reason && <p className="note">Silinmə səbəbi: {l.removal_reason}</p>}
                <div className="actions">
                  {l.moderation !== 'removed' && <Button small variant="danger" onClick={() => setRemoving(l.id)}>Sil</Button>}
                  {l.moderation !== 'approved' && <Button small variant="primary" onClick={() => act(() => moderateListing(l.id, 'approved'), 'Elan təsdiqləndi')}>Təsdiqlə</Button>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {removing && (
        <ReasonDialog title="Elanı sil" confirmLabel="Elanı sil" danger presets={REMOVE_PRESETS}
          message="Elan alıcılardan gizlənəcək, satıcıya səbəb bildiriləcək."
          onConfirm={(r) => moderateListing(removing, 'removed', r)} onClose={() => setRemoving(null)} />
      )}
    </>
  );
}
