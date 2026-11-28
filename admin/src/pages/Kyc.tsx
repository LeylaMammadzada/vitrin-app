import { useState } from 'react';
import { reviewKyc, useDB } from '../data/api';
import { fmtDate, timeAgo } from '../lib';
import { Avatar, Badge, Button, Empty, PageHeader, ReasonDialog, Tabs, useAction } from '../components/ui';

const REJECT_PRESETS = [
  'Şəkil bulanıqdır, yenidən çəkin',
  'Selfie vəsiqədəki şəxslə uyğun gəlmir',
  'Vəsiqənin müddəti bitib',
  'Sənədin hər iki tərəfi lazımdır',
];

export function Kyc() {
  const db = useDB();
  const [tab, setTab] = useState<'pending' | 'done'>('pending');
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const act = useAction();

  const pending = db.kyc.filter((k) => k.status === 'pending').sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));
  const done = db.kyc.filter((k) => k.status !== 'pending');
  const rows = tab === 'pending' ? pending : done;
  const selected = db.kyc.find((k) => k.id === (openId ?? rows[0]?.id));
  const user = selected && db.profiles.find((p) => p.id === selected.user_id);

  return (
    <>
      <PageHeader title="KYC təsdiqi" sub="Satıcı olmaq istəyənlərin şəxsiyyət yoxlaması. Ən köhnə müraciət yuxarıdadır." />
      <Tabs value={tab} onChange={(t) => { setTab(t); setOpenId(null); }} items={[
        { id: 'pending', label: 'Gözləyir', count: pending.length },
        { id: 'done', label: 'Baxılıb', count: done.length },
      ]} />

      {rows.length === 0 ? <Empty>Növbə boşdur 🎉</Empty> : (
        <div className="split">
          <ul className="list">
            {rows.map((k) => {
              const p = db.profiles.find((x) => x.id === k.user_id)!;
              return (
                <li key={k.id}>
                  <button className={selected?.id === k.id ? 'row active' : 'row'} onClick={() => setOpenId(k.id)}>
                    <Avatar name={p.full_name} />
                    <span className="row-main">
                      <b>{p.full_name}</b>
                      <span className="muted small">{k.method === 'sima' ? 'SİMA' : 'Vəsiqə + selfie'} · {timeAgo(k.submitted_at)}</span>
                    </span>
                    {k.status === 'pending' ? <FaceMatch v={k.face_match} /> : <Badge tone={k.status === 'verified' ? 'success' : 'danger'}>{k.status === 'verified' ? 'Təsdiq' : 'Rədd'}</Badge>}
                  </button>
                </li>
              );
            })}
          </ul>

          {selected && user && (
            <article className="card detail">
              <div className="detail-head">
                <Avatar name={user.full_name} />
                <div>
                  <h2>{user.full_name}</h2>
                  <p className="muted small">@{user.handle} · {user.phone} · {user.city}</p>
                </div>
                {user.is_blogger && <Badge tone="gold">Blogger</Badge>}
              </div>

              <dl className="facts">
                <div><dt>Üsul</dt><dd>{selected.method === 'sima' ? 'SİMA (rəqəmsal imza)' : 'Şəxsiyyət vəsiqəsi + selfie'}</dd></div>
                <div><dt>Vəsiqə №</dt><dd>{selected.id_number_masked}</dd></div>
                <div><dt>Üz uyğunluğu</dt><dd><FaceMatch v={selected.face_match} /></dd></div>
                <div><dt>Göndərilib</dt><dd>{fmtDate(selected.submitted_at)}</dd></div>
              </dl>

              <div className="docs">
                {selected.document_paths.map((d) => (
                  <figure key={d} className="doc">
                    <div className="doc-img">{d.endsWith('.json') ? '🔐' : d.includes('selfie') ? '🤳' : '🪪'}</div>
                    <figcaption className="small muted">{d.split('/').pop()}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="muted small">Şəkillər private Storage-dadır, 60 saniyəlik imzalı link ilə açılır və heç yerdə yüklənmir.</p>

              {selected.status === 'pending' ? (
                <div className="actions">
                  <Button variant="danger" onClick={() => setRejecting(selected.id)}>Rədd et</Button>
                  <Button variant="primary" onClick={() => act(() => reviewKyc(selected.id, 'verified'), 'Təsdiqləndi: istifadəçi indi satıcıdır')}>Təsdiqlə</Button>
                </div>
              ) : (
                <p className="note">
                  {selected.status === 'verified' ? '✓ Təsdiqlənib' : `✕ Rədd edilib: ${selected.reject_reason}`} · {selected.reviewed_by}, {selected.reviewed_at && fmtDate(selected.reviewed_at)}
                </p>
              )}
            </article>
          )}
        </div>
      )}

      {rejecting && (
        <ReasonDialog title="KYC müraciətini rədd et" confirmLabel="Rədd et" danger presets={REJECT_PRESETS}
          message="İstifadəçi səbəbi SMS və tətbiqdə görəcək və yenidən müraciət edə biləcək."
          onConfirm={(r) => reviewKyc(rejecting, 'rejected', r)} onClose={() => setRejecting(null)} />
      )}
    </>
  );
}

function FaceMatch({ v }: { v?: number }) {
  if (v === undefined) return null;
  return <Badge tone={v >= 85 ? 'success' : v >= 70 ? 'warning' : 'danger'}>Üz {v}%</Badge>;
}
