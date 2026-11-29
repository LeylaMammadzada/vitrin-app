/**
 * IMEI köməkçiləri. Heç nə import etmir (Deno + Jest-də test olunur).
 * App-dakı isValidImei() (src/app/sell/imei.tsx) ilə eyni Luhn qaydası.
 */
export type ImeiResult = 'clean' | 'blacklisted' | 'mismatch' | 'icloud_locked' | 'error';

export function isValidImei(imei: string): boolean {
  if (!/^\d{15}$/.test(imei)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(imei[i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

const truthy = (v: unknown) => v === true || (typeof v === 'string' && /^(yes|on|true|blacklisted|lost|stolen|locked)$/i.test(v.trim()));

/**
 * Provayder cavabındakı sahələrdən nəticə. imeicheck.net-in "properties" adları
 * (gsmaBlacklisted, blacklistStatus, fmiOn, deviceName/modelName); başqa provayder üçün eyni adlara çevirin.
 */
export function classifyImei(p: Record<string, unknown>): { result: ImeiResult; model: string | null } {
  const model = (p.deviceName ?? p.modelName ?? p.model ?? null) as string | null;
  const blacklisted = truthy(p.gsmaBlacklisted) || truthy(p.blacklistStatus) || truthy(p.lostMode);
  if (blacklisted) return { result: 'blacklisted', model };
  if (truthy(p.fmiOn) || truthy(p.icloudLock)) return { result: 'icloud_locked', model };
  if (!model && Object.keys(p).length === 0) return { result: 'error', model: null };
  return { result: 'clean', model };
}
