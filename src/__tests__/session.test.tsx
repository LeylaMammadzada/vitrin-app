import { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { SessionProvider, useSession } from '@/store/session';

const wrapper = ({ children }: { children: ReactNode }) => <SessionProvider>{children}</SessionProvider>;

describe('sessiya', () => {
  it('giriş, KYC və çıxış', async () => {
    const { result } = await renderHook(() => useSession(), { wrapper });
    expect(result.current.userId).toBeNull();
    expect(result.current.kycStatus).toBe('none');

    await act(async () => {
      result.current.setPhone('501234567');
      result.current.signIn('u1');
      result.current.setKycMethod('sima');
      result.current.setKycStatus('verified');
    });
    expect(result.current).toMatchObject({ phone: '501234567', userId: 'u1', kycMethod: 'sima', kycStatus: 'verified' });

    await act(async () => result.current.signOut());
    expect(result.current).toMatchObject({ phone: null, userId: null, kycMethod: null, kycStatus: 'none' });
  });

  it('provider olmadan istifadə xəta verir', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useSession())).rejects.toThrow(/SessionProvider/);
    spy.mockRestore();
  });
});
