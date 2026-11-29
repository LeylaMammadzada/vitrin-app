import { useState } from 'react';
import { resolveDispute, useDB } from '../data/api';
import { azn, fmtDate, timeAgo } from '../lib';
import { Badge, Button, Empty, PageHeader, ReasonDialog, Tabs } from '../components/ui';
import type { AdminUser, DisputeReason, OrderStatus } from '../data/types';

const STATUS: Record<OrderStatus, [string, 'neutral' | 'success' | 'warning' | 'danger' | 'info']> = {
  pending_payment: ['Ödəniş gözlənilir', 'neutral'],
  paid_escrow: ['Ödənilib · escrow', 'info'],
  shipped: ['Yoldadır', 'info'],
  delivered: ['Çatdırılıb', 'warning'],
  completed: ['Tamamlanıb', 'success'],
  disputed: ['Mübahisə', 'danger'],
  refunded: ['Geri qaytarılıb', 'neutral'],
  cancelled: ['Ləğv', 'neutral'],
};
const REASON: Record<DisputeReason, string> = {
  not_as_described: 'Təsvirə uyğun deyil', not_received: 'Çatmayıb', fake: 'Saxta məhsul', damaged: 'Zədəli', other: 'Digər',
};

export function Orders({ me }: { me: AdminUser }) {
  const db = useDB();
  const [tab, setTab] = useState<'disputes' | 'orders'>('disputes');
  const [action, setAction] = useState<{ id: string; outcome: 'released' | 'refunded' } | null>(null);
  const open = db.disputes.filter((d) => d.status === 'open');
  const user = (id: string) => db.profiles.find((p) => p.id === id);

  return (
    <>
      <PageHeader title="Sifarişlər və escrow" sub="Pul bank tərəfdaşında saxlanılır. Alıcı 48 saat ərzində təsdiqləmirsə, avtomatik satıcıya buraxılır." />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'disputes', label: 'Mübahisələr', count: open.length },
        { id: 'orders', label: 'Bütün sifarişlər', count: db.orders.length },
      ]} />

      {tab === 'disputes' && (db.disputes.length === 0 ? <Empty>Mübahisə yoxdur</Empty> : (
        <div className="cards wide">
          {db.disputes.map((d) => {
            const o = db.orders.find((x) => x.id === d.order_id)!;
            const l = db.listings.find((x) => x.id === o.listing_id);
            const buyer = user(o.buyer_id), seller = user(o.seller_id);
            return (
              <article key={d.id} className="card dispute">
                <div className="dispute-head">
                  <div>
                    <b>{o.id}</b> · {l?.title}
                    <div className="muted small">Açılıb {timeAgo(d.opened_at)} · {d.evidence_count} sübut (şəkil/video)</div>
                  </div>
                  <div className="right">
                    <span className="price">{azn(o.amount)}</span>
                    {d.status === 'open' ? <Badge tone="danger">{REASON[d.reason]}</Badge> : <Badge tone="success">{d.status === 'released' ? 'Satıcıya buraxıldı' : 'Alıcıya qaytarıldı'}</Badge>}
                  </div>
                </div>
                <div className="convo">
                  <div className="bubble buyer"><span className="small muted">Alıcı @{buyer?.handle}</span>{d.message}</div>
                  {d.seller_reply
                    ? <div className="bubble seller"><span className="small muted">Satıcı @{seller?.handle}{seller?.blocked_at ? ' (bloklanıb)' : ''}</span>{d.seller_reply}</div>
                    : <div className="bubble seller empty-b"><span className="small muted">Satıcı @{seller?.handle}</span>Hələ cavab verməyib</div>}
                </div>
                {d.status === 'open' ? (
                  me.role === 'admin' ? (
                    <div className="actions">
                      <Button variant="secondary" onClick={() => setAction({ id: d.id, outcome: 'refunded' })}>Alıcıya qaytar</Button>
                      <Button variant="primary" onClick={() => setAction({ id: d.id, outcome: 'released' })}>Satıcıya burax</Button>
                    </div>
                  ) : <p className="note">Pul əməliyyatlarına yalnız admin rolu qərar verə bilər.</p>
                ) : <p className="note">Qərar: {d.resolution_note} · {d.resolved_at && fmtDate(d.resolved_at)}</p>}
              </article>
            );
          })}
        </div>
      ))}

      {tab === 'orders' && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Sifariş</th><th>Məhsul</th><th>Alıcı → Satıcı</th><th>Məbləğ</th><th>Komissiya</th><th>Status</th></tr></thead>
            <tbody>
              {db.orders.map((o) => {
                const [label, tone] = STATUS[o.status];
                return (
                  <tr key={o.id}>
                    <td><b className="mono">{o.id}</b><div className="muted small">{timeAgo(o.created_at)}</div></td>
                    <td>{db.listings.find((l) => l.id === o.listing_id)?.title}<div className="muted small">{o.courier}</div></td>
                    <td className="small">@{user(o.buyer_id)?.handle} → @{user(o.seller_id)?.handle}</td>
                    <td>{azn(o.amount)}</td>
                    <td className="muted">{azn(o.commission)}</td>
                    <td><Badge tone={tone}>{label}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {action && (() => {
        const d = db.disputes.find((x) => x.id === action.id)!;
        const o = db.orders.find((x) => x.id === d.order_id)!;
        const toSeller = action.outcome === 'released';
        return (
          <ReasonDialog
            title={toSeller ? 'Pulu satıcıya burax' : 'Pulu alıcıya qaytar'}
            confirmLabel={toSeller ? `${azn(o.amount - o.commission)} burax` : `${azn(o.amount)} qaytar`}
            danger={!toSeller}
            message={<>
              <p><b>Bu əməliyyat geri qaytarıla bilməz.</b> Bank tərəfdaşına köçürmə əmri göndəriləcək.</p>
              <p className="small muted">{toSeller ? `Satıcıya ${azn(o.amount - o.commission)} (komissiya ${azn(o.commission)} çıxılır).` : `Alıcıya tam məbləğ ${azn(o.amount)} qaytarılır, satıcının reytinqinə qeyd düşür.`}</p>
            </>}
            placeholder="Qərarın izahı: hansı sübutlara baxıldı…"
            onConfirm={(r) => resolveDispute(action.id, action.outcome, r)} onClose={() => setAction(null)} />
        );
      })()}
    </>
  );
}
