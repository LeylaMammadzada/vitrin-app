import { digitsOnly, formatAzPhone, isValidAzPhone, maskAzPhone, MOCK_OTP, sendOtp, verifyOtp } from '@/services/auth';

describe('Azərbaycan telefon nömrəsi', () => {
  it('rəqəm olmayan simvolları silir', () => {
    expect(digitsOnly('+994 (50) 123-45-67')).toBe('994501234567');
  });

  it.each(['10', '50', '51', '55', '60', '70', '77', '99'])('%s operator prefiksini qəbul edir', (p) => {
    expect(isValidAzPhone(`${p}1234567`)).toBe(true);
  });

  it.each([
    ['qısa nömrə', '5012345'],
    ['uzun nömrə', '5012345678'],
    ['naməlum prefiks', '401234567'],
    ['boş', ''],
  ])('%s rədd olunur', (_, v) => {
    expect(isValidAzPhone(v)).toBe(false);
  });

  it('yazarkən hissə-hissə formatlayır', () => {
    expect(formatAzPhone('5')).toBe('5');
    expect(formatAzPhone('501')).toBe('50 1');
    expect(formatAzPhone('5012345')).toBe('50 123 45');
    expect(formatAzPhone('501234567')).toBe('50 123 45 67');
    expect(formatAzPhone('50123456789')).toBe('50 123 45 67');
  });

  it('OTP ekranında nömrəni qismən gizlədir', () => {
    expect(maskAzPhone('501234567')).toBe('+994 50 123 •• 67');
    expect(maskAzPhone('50123')).toBe('+994 50 123');
  });
});

describe('OTP (mock rejim)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  async function run<T>(p: Promise<T>) {
    await jest.runAllTimersAsync();
    return p;
  }

  it('düzgün nömrəyə kod göndərir', async () => {
    await expect(run(sendOtp('501234567'))).resolves.toEqual({ ok: true });
  });

  it('yanlış nömrəyə kod göndərmir', async () => {
    await expect(run(sendOtp('401234567'))).resolves.toEqual({ ok: false, error: 'invalid_phone' });
  });

  it('düzgün kodu qəbul edir', async () => {
    const res = await run(verifyOtp('501234567', MOCK_OTP));
    expect(res.ok).toBe(true);
  });

  it('yanlış kodu rədd edir', async () => {
    await expect(run(verifyOtp('501234567', '000000'))).resolves.toEqual({ ok: false, error: 'invalid_code' });
  });
});
