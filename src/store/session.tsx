import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type KycMethod = 'sima' | 'id-selfie';
export type KycStatus = 'none' | 'pending' | 'verified' | 'rejected';

type Session = {
  phone: string | null; // yalnız yerli 9 rəqəm, məs. "501234567"
  userId: string | null;
  kycMethod: KycMethod | null;
  kycStatus: KycStatus;
  setPhone: (p: string) => void;
  signIn: (userId: string) => void;
  setKycMethod: (m: KycMethod) => void;
  setKycStatus: (s: KycStatus) => void;
  signOut: () => void;
};

const Ctx = createContext<Session | null>(null);

/** Sprint 1: yaddaşda saxlanan sadə sessiya. Sonra Supabase sessiyası + SecureStore. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [phone, setPhone] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [kycMethod, setKycMethod] = useState<KycMethod | null>(null);
  const [kycStatus, setKycStatus] = useState<KycStatus>('none');

  const value = useMemo<Session>(() => ({
    phone, userId, kycMethod, kycStatus,
    setPhone, setKycMethod, setKycStatus,
    signIn: (id) => setUserId(id),
    signOut: () => { setUserId(null); setPhone(null); setKycMethod(null); setKycStatus('none'); },
  }), [phone, userId, kycMethod, kycStatus]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession SessionProvider daxilində istifadə olunmalıdır');
  return s;
}
