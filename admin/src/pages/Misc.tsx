import { useState } from 'react';
import { decideImei, resolveReport, toggleCategory, upsertCategory, useDB } from '../data/api';
import { fmtDate, timeAgo } from '../lib';
import { Badge, Button, Empty, Modal, PageHeader, Tabs, useAction } from '../components/ui';
import type { AdminUser, Category, ImeiResult } from '../data/types';

// ---------- IMEI ----------
const IMEI: Record<ImeiResult, [string, 'success' | 'danger' | 'warning' | 'neutral']> = {
  clean: ['Təmiz', 'success'],
  blacklisted: ['Qara siyahıda (oğurluq)', 'danger'],
  icloud_locked: ['iCloud kilidli', 'danger'],
  mismatch: ['Model uyğun deyil', 'warning'],
  error: ['Yoxlanmadı', 'neutral'],
};

export function Imei() {
  const db = useDB();
  const [tab, setTab] = useState<'issues' | 'all'>('issues');
  const act = useAction();
  const issues = db.imei.filter((i) => i.result !== 'clean' && !i.admin_decision);
  const rows = tab === 'issues' ? issues : db.imei;
  return (
    <>
      <PageHeader title="IMEI yoxlamaları" sub="Telefon elanlarında IMEI avtomatik yoxlanır. Problemli nəticəni təsdiqləsəniz elan silinir." />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'issues', label: 'Baxılmalı', count: issues.length }, { id: 'all', label: 'Hamısı', count: db.imei.length }]} />
      {rows.length === 0 ? <Empty>Problemli IMEI yoxdur</Empty> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>IMEI</th><th>Elan</th><th>İddia / tapılan</th><th>Nəticə</th><th aria-label="Əməliyyatlar" /></tr></thead>
            <tbody>
              {rows.map((c) => {
                const l = db.listings.find((x) => x.id === c.listing_id);
                const [label, tone] = IMEI[c.result];
                return (
                  <tr key={c.id}>
                    <td><span className="mono">{c.imei}</span><div className="muted small">{c.source} · {timeAgo(c.checked_at)}</div></td>
                    <td>{l?.title}</td>
                    <td className="small">{c.model_claimed}{c.model_found && c.model_found !== c.model_claimed && <> → <b>{c.model_found}</b></>}</td>
                    <td><Badge tone={tone}>{label}</Badge></td>
                    <td>
                      {c.admin_decision ? <span className="muted small">{c.admin_decision === 'confirmed' ? 'Təsdiqlənib' : 'Ləğv edilib'}</span>
                        : c.result !== 'clean' && (
                          <div className="actions tight">
                            <Button small variant="ghost" onClick={() => act(() => decideImei(c.id, 'overridden'))}>Səhvdir</Button>
                            <Button small variant="danger" onClick={() => act(() => decideImei(c.id, 'confirmed'), 'Təsdiqləndi, elan silindi')}>Təsdiqlə və sil</Button>
                          </div>
                        )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------- Şikayətlər ----------
const TARGET = { listing: 'Elan', user: 'İstifadəçi', message: 'Mesaj' } as const;

export function Reports() {
  const db = useDB();
  const [tab, setTab] = useState<'open' | 'closed'>('open');
  const act = useAction();
  const rows = db.reports.filter((r) => (tab === 'open' ? r.status === 'open' : r.status !== 'open'));
  const targetName = (t: string, id: string) =>
    t === 'listing' ? db.listings.find((l) => l.id === id)?.title : t === 'user' ? '@' + db.profiles.find((p) => p.id === id)?.handle : id;
  return (
    <>
      <PageHeader title="Şikayətlər" sub="İstifadəçilərin elan, profil və mesajlar barədə şikayətləri" />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'open', label: 'Açıq', count: db.reports.filter((r) => r.status === 'open').length },
        { id: 'closed', label: 'Bağlanıb', count: db.reports.filter((r) => r.status !== 'open').length },
      ]} />
      {rows.length === 0 ? <Empty>Açıq şikayət yoxdur</Empty> : (
        <div className="cards">
          {rows.map((r) => (
            <article key={r.id} className="card">
              <div className="badges"><Badge tone="info">{TARGET[r.target_type]}</Badge><Badge tone="danger">{r.reason}</Badge></div>
              <p><b>{targetName(r.target_type, r.target_id)}</b></p>
              <p className="small">{r.details}</p>
              <p className="muted small">Şikayətçi @{db.profiles.find((p) => p.id === r.reporter_id)?.handle} · {timeAgo(r.created_at)}</p>
              {r.status === 'open' ? (
                <div className="actions">
                  <Button small variant="ghost" onClick={() => act(() => resolveReport(r.id, 'dismissed'))}>Əsassızdır</Button>
                  <Button small variant="primary" onClick={() => act(() => resolveReport(r.id, 'actioned'))}>Tədbir görüldü</Button>
                </div>
              ) : <p className="note">{r.status === 'actioned' ? 'Tədbir görülüb' : 'Rədd edilib'}</p>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- Kateqoriyalar ----------
export function Categories({ me }: { me: AdminUser }) {
  const db = useDB();
  const act = useAction();
  const [edit, setEdit] = useState<Partial<Category> | null>(null);
  const roots = db.categories.filter((c) => !c.parent_id).sort((a, b) => a.sort - b.sort);
  const canEdit = me.role === 'admin';
  return (
    <>
      <PageHeader title="Kateqoriyalar" sub={canEdit ? 'Söndürülmüş kateqoriya tətbiqdə görünmür.' : 'Kateqoriyaları yalnız admin dəyişə bilər.'}
        right={canEdit && <Button variant="primary" onClick={() => setEdit({ parent_id: null, active: true, requires_imei: false })}>+ Kateqoriya</Button>} />
      <div className="cards">
        {roots.map((r) => (
          <article key={r.id} className={r.active ? 'card' : 'card dim'}>
            <div className="cat-head">
              <h3>{r.name} <span className="muted small">/{r.slug}</span></h3>
              {canEdit && <label className="switch"><input type="checkbox" checked={r.active} onChange={() => act(() => toggleCategory(r.id))} /><span>{r.active ? 'Aktiv' : 'Sönülü'}</span></label>}
            </div>
            <ul className="cat-list">
              {db.categories.filter((c) => c.parent_id === r.id).sort((a, b) => a.sort - b.sort).map((c) => (
                <li key={c.id} className={c.active ? '' : 'dim'}>
                  <span>{c.name} {c.requires_imei && <Badge tone="info">IMEI</Badge>}</span>
                  <span className="muted small">{c.listing_count} elan</span>
                  {canEdit && <span className="actions tight">
                    <Button small variant="ghost" onClick={() => setEdit(c)}>Dəyiş</Button>
                    <Button small variant="ghost" onClick={() => act(() => toggleCategory(c.id))}>{c.active ? 'Söndür' : 'Aç'}</Button>
                  </span>}
                </li>
              ))}
            </ul>
            {canEdit && <button className="link" onClick={() => setEdit({ parent_id: r.id, active: true, requires_imei: false })}>+ Alt kateqoriya</button>}
          </article>
        ))}
      </div>
      {edit && <CategoryForm initial={edit} roots={roots} onClose={() => setEdit(null)} />}
    </>
  );
}

function CategoryForm({ initial, roots, onClose }: { initial: Partial<Category>; roots: Category[]; onClose: () => void }) {
  const [c, setC] = useState(initial);
  const act = useAction();
  const slugify = (s: string) => s.toLowerCase().replace(/ə/g, 'e').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const save = () => act(async () => {
    if (!c.name?.trim()) throw new Error('Ad boş ola bilməz');
    await upsertCategory({ id: c.id ?? 'c' + Date.now(), parent_id: c.parent_id ?? null, name: c.name.trim(), slug: c.slug || slugify(c.name), active: c.active ?? true, requires_imei: !!c.requires_imei });
    onClose();
  });
  return (
    <Modal title={c.id ? 'Kateqoriyanı dəyiş' : 'Yeni kateqoriya'} onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Ləğv et</Button><Button variant="primary" onClick={save}>Yadda saxla</Button></>}>
      <label className="field"><span>Ad</span><input value={c.name ?? ''} onChange={(e) => setC({ ...c, name: e.target.value })} autoFocus /></label>
      <label className="field"><span>Slug (URL)</span><input value={c.slug ?? ''} placeholder={c.name ? slugify(c.name) : ''} onChange={(e) => setC({ ...c, slug: e.target.value })} /></label>
      <label className="field"><span>Əsas kateqoriya</span>
        <select value={c.parent_id ?? ''} onChange={(e) => setC({ ...c, parent_id: e.target.value || null })}>
          <option value="">— Yoxdur (əsas kateqoriya) —</option>
          {roots.filter((r) => r.id !== c.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </label>
      <label className="check"><input type="checkbox" checked={!!c.requires_imei} onChange={(e) => setC({ ...c, requires_imei: e.target.checked })} /> Elan üçün IMEI mütləqdir</label>
    </Modal>
  );
}

// ---------- Audit ----------
export function Audit() {
  const db = useDB();
  return (
    <>
      <PageHeader title="Audit jurnalı" sub="Hər admin əməliyyatı burada qalır və silinə bilməz." />
      {db.audit.length === 0 ? <Empty>Hələ əməliyyat yoxdur</Empty> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Vaxt</th><th>Admin</th><th>Əməliyyat</th><th>Obyekt</th><th>Qeyd</th></tr></thead>
            <tbody>
              {db.audit.map((a) => (
                <tr key={a.id}><td className="small muted">{fmtDate(a.at)}</td><td>{a.admin_name}</td><td><b>{a.action}</b></td><td>{a.target}</td><td className="small">{a.note}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
