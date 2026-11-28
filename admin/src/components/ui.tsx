import { createContext, useContext, useState, type ReactNode } from 'react';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold';

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Button({
  variant = 'secondary', small, children, ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; small?: boolean }) {
  return <button className={`btn btn-${variant}${small ? ' btn-sm' : ''}`} {...rest}>{children}</button>;
}

export function Avatar({ name, hue }: { name: string; hue?: number }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  const h = hue ?? [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return <span className="avatar" style={{ background: `hsl(${h} 35% 88%)`, color: `hsl(${h} 40% 28%)` }}>{initials}</span>;
}

export function Thumb({ hue, label }: { hue: number; label: string }) {
  return (
    <span className="thumb" style={{ background: `linear-gradient(135deg, hsl(${hue} 40% 82%), hsl(${hue} 35% 62%))` }} aria-label={label}>
      {label.slice(0, 1)}
    </span>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((i) => (
        <button key={i.id} role="tab" aria-selected={value === i.id} className={value === i.id ? 'tab active' : 'tab'} onClick={() => onChange(i.id)}>
          {i.label}{i.count !== undefined && <span className="tab-count">{i.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

// ---------- Modal ----------
export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Bağla">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Səbəb tələb edən təsdiq pəncərəsi (rədd, blok, sil, pul burax və s.) */
export function ReasonDialog({
  title, message, confirmLabel, danger, presets, requireReason = true, placeholder, onConfirm, onClose,
}: {
  title: string; message?: ReactNode; confirmLabel: string; danger?: boolean; presets?: string[];
  requireReason?: boolean; placeholder?: string; onConfirm: (reason: string) => Promise<void>; onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const toast = useToast();
  const submit = async () => {
    setBusy(true); setErr('');
    try { await onConfirm(reason); toast('Yadda saxlanıldı'); onClose(); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <Button variant="ghost" onClick={onClose}>Ləğv et</Button>
      <Button variant={danger ? 'danger' : 'primary'} disabled={busy || (requireReason && !reason.trim())} onClick={submit}>{busy ? 'Gözləyin…' : confirmLabel}</Button>
    </>}>
      {message && <div className="dialog-msg">{message}</div>}
      {presets && (
        <div className="chips">
          {presets.map((p) => <button key={p} className={reason === p ? 'chip active' : 'chip'} onClick={() => setReason(p)}>{p}</button>)}
        </div>
      )}
      <label className="field">
        <span>{requireReason ? 'Səbəb (istifadəçiyə və audit jurnalına yazılır)' : 'Qeyd (istəyə bağlı)'}</span>
        <textarea rows={3} value={reason} placeholder={placeholder} onChange={(e) => setReason(e.target.value)} />
      </label>
      {err && <p className="error">{err}</p>}
    </Modal>
  );
}

// ---------- Toast ----------
const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const show = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 2400); };
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div className="toast" role="status">{msg}</div>}
    </ToastCtx.Provider>
  );
}

/** Async əməliyyatı xəta toast-u ilə işlədir */
export function useAction() {
  const toast = useToast();
  return async (fn: () => Promise<void>, ok = 'Yadda saxlanıldı') => {
    try { await fn(); toast(ok); } catch (e) { toast('⚠ ' + (e as Error).message); }
  };
}
