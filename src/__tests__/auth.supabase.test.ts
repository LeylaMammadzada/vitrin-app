// Real (Supabase) rejim: saxta müştəri ilə xəta xəritələməsi və E.164 formatı
import { MOCK_MODE, sendOtp, toE164, verifyOtp } from '@/services/auth';

const mockSignIn = jest.fn();
const mockVerify = jest.fn();

jest.mock('@/services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { auth: { signInWithOtp: (...a: unknown[]) => mockSignIn(...a), verifyOtp: (...a: unknown[]) => mockVerify(...a) } },
}));

describe('auth — Supabase rejimi', () => {
  beforeEach(() => jest.clearAllMocks());

  it('mock rejim söndürülüb', () => {
    expect(MOCK_MODE).toBe(false);
  });

  it('nömrəni E.164 formatında göndərir', async () => {
    mockSignIn.mockResolvedValue({ error: null });
    await expect(sendOtp('519212393')).resolves.toEqual({ ok: true });
    expect(mockSignIn).toHaveBeenCalledWith({ phone: '+994519212393' });
    expect(toE164('501234567')).toBe('+994501234567');
  });

  it('yanlış nömrəni serverə göndərmir', async () => {
    await expect(sendOtp('401234567')).resolves.toEqual({ ok: false, error: 'invalid_phone' });
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: 429, code: 'over_sms_send_rate_limit' }, 'rate_limited'],
    [{ status: 400, code: 'phone_provider_disabled' }, 'sms_unavailable'],
    [{ status: 500, code: 'sms_send_failed' }, 'sms_unavailable'],
    [{ status: 400, code: 'validation_failed' }, 'invalid_phone'],
    [{ status: 0, message: 'Network request failed' }, 'network'],
  ])('göndərmə xətası %j → %s', async (err, expected) => {
    mockSignIn.mockResolvedValue({ error: err });
    await expect(sendOtp('519212393')).resolves.toEqual({ ok: false, error: expected });
  });

  it('şəbəkə istisnasını tutur', async () => {
    mockSignIn.mockRejectedValue(new Error('offline'));
    await expect(sendOtp('519212393')).resolves.toEqual({ ok: false, error: 'network' });
  });

  it('düzgün kodda istifadəçi id-si qaytarır', async () => {
    mockVerify.mockResolvedValue({ data: { user: { id: 'u-123' } }, error: null });
    await expect(verifyOtp('519212393', '123456')).resolves.toEqual({ ok: true, userId: 'u-123' });
    expect(mockVerify).toHaveBeenCalledWith({ phone: '+994519212393', token: '123456', type: 'sms' });
  });

  it.each([
    [{ code: 'otp_expired' }, 'invalid_code'],
    [{ status: 429 }, 'rate_limited'],
  ])('təsdiq xətası %j → %s', async (err, expected) => {
    mockVerify.mockResolvedValue({ data: { user: null }, error: err });
    await expect(verifyOtp('519212393', '000000')).resolves.toEqual({ ok: false, error: expected });
  });
});
