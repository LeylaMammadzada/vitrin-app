/**
 * Didit (https://didit.me) — şəxsiyyət yoxlaması: vəsiqə OCR + canlılıq (liveness) + üz uyğunluğu.
 * API v3. İstifadəçi Didit-in hosted səhifəsində (brauzerdə) yoxlamanı keçir, nəticə webhook ilə gəlir.
 * Vəsiqə/selfie şəkilləri bizim serverə və bazaya GƏLMİR — Didit-də qalır (şəxsi məlumat riski azdır).
 */
import { hmacHex, safeEqual } from './http.ts';

const BASE = 'https://verification.didit.me/v3';

export type DiditSession = { session_id: string; url: string; status: string };

export async function createDiditSession(apiKey: string, workflowId: string, userId: string, callback?: string): Promise<DiditSession> {
  const res = await fetch(`${BASE}/session/`, {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ workflow_id: workflowId, vendor_data: userId, ...(callback ? { callback } : {}), language: 'az' }),
  });
  if (!res.ok) throw new Error(`didit_${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
  return await res.json();
}

/** Webhook statusu → bizim kyc_status. null = hələ son nəticə deyil (pending qalır). */
export function mapDiditStatus(status: string): { status: 'verified' | 'rejected' | null; reason?: string } {
  switch (status) {
    case 'Approved': return { status: 'verified' };
    case 'Declined': return { status: 'rejected', reason: 'Sənəd və ya selfie yoxlamadan keçmədi. Yenidən cəhd edin.' };
    case 'Expired':
    case 'Abandoned':
    case 'Kyc Expired': return { status: 'rejected', reason: 'Yoxlama tamamlanmadı. Yenidən başlayın.' };
    default: return { status: null }; // Not Started, In Progress, In Review (admin növbəsi), Awaiting User, Resubmitted
  }
}

// deno-lint-ignore no-explicit-any
const sortKeys = (v: any): any =>
  Array.isArray(v) ? v.map(sortKeys)
    : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v;

/**
 * İmza yoxlaması: X-Signature-V2 (sıralanmış açarlı kompakt JSON) və ya X-Signature (xam body), HMAC-SHA256 hex.
 * X-Timestamp 5 dəqiqədən köhnədirsə rədd (replay hücumu).
 */
export async function verifyDiditWebhook(req: Request, raw: string, secret: string): Promise<boolean> {
  const ts = Number(req.headers.get('x-timestamp') ?? 0);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) return false;
  const v2 = req.headers.get('x-signature-v2');
  if (v2) {
    try {
      const canonical = JSON.stringify(sortKeys(JSON.parse(raw)));
      if (safeEqual(await hmacHex(secret, canonical), v2)) return true;
    } catch { /* xam body ilə yoxla */ }
  }
  const sig = req.headers.get('x-signature');
  return !!sig && safeEqual(await hmacHex(secret, raw), sig);
}

/** Qərardan yalnız lazım olan, həssas olmayan sahələr (tam sənəd nömrəsi saxlanmır) */
// deno-lint-ignore no-explicit-any
export function summarizeDecision(decision: any): { faceMatch: number | null; idMasked: string | null } {
  const idv = decision?.id_verifications?.[0] ?? decision?.id_verification ?? null;
  const fm = decision?.face_matches?.[0] ?? decision?.face_match ?? null;
  const doc: string | undefined = idv?.document_number ?? idv?.personal_number;
  const score = typeof fm?.score === 'number' ? fm.score : typeof fm?.similarity === 'number' ? fm.similarity : null;
  return {
    faceMatch: score == null ? null : Math.round((score <= 1 ? score * 100 : score) * 100) / 100,
    idMasked: doc ? '•••••' + String(doc).slice(-2) : null,
  };
}
