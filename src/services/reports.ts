/** Şikayət: elan, istifadəçi və ya mesaj haqqında. Admin paneldə "Şikayətlər" bölməsinə düşür. */
import { db, LIVE, must, requireUserId } from './db';

export const REPORT_REASONS = ['Saxta məhsul', 'Fırıldaqçılıq şübhəsi', 'Qadağan olunmuş məhsul', 'Təhqir / spam', 'Digər'] as const;
export type ReportTarget = 'listing' | 'user' | 'message';

export async function sendReport(targetType: ReportTarget, targetId: string, reason: string, details?: string) {
  if (!LIVE) { await new Promise((r) => setTimeout(r, 400)); return; }
  const uid = await requireUserId();
  await must(db().from('reports').insert({ target_type: targetType, target_id: targetId, reporter_id: uid, reason, details: details?.trim() || null }));
}
