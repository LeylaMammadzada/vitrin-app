import { createContext, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useContext } from 'react';
import { supabase } from '@/services/supabase';
import { setAccessTokenProvider } from '@/services/listingAi';
import { getMyProfile, MyProfile } from '@/services/profile';
import { clearFavorites, loadFavorites } from '@/services/favorites';
import { completeGoogleRedirect } from '@/services/google';

export type KycMethod = 'sima' | 'id-selfie';
export type KycStatus = 'none' | 'pending' | 'verified' | 'rejected';

type Session = {
  /** Saxlanmış sessiya yoxlanılıb (app açılanda) */
  ready: boolean;
  phone: string | null; // yalnız yerli 9 rəqəm, məs. "501234567"
  userId: string | null;
  profile: MyProfile | null;
  kycMethod: KycMethod | null;
  kycStatus: KycStatus;
  setPhone: (p: string) => void;
  signIn: (userId: string) => void;
  setKycMethod: (m: KycMethod) => void;
  setKycStatus: (s: KycStatus) => void;
  refreshProfile: () => Promise<void>;
  signOut: () => void;
};

const Ctx = createContext<Session | null>(null);

// AI elan funksiyası istifadəçi tokeni ilə çağırılır
if (supabase) {
  const sb = supabase;
  setAccessTokenProvider(async () => (await sb.auth.getSession()).data.session?.access_token ?? null);
}

/** Supabase sessiyası (AsyncStorage-da saxlanır) + profil (KYC statusu bazadan) */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabase);
  const [phone, setPhone] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [kycMethod, setKycMethod] = useState<KycMethod | null>(null);
  const [kycStatus, setKycStatus] = useState<KycStatus>('none');

  const refreshProfile = useCallback(async () => {
    try {
      const p = await getMyProfile();
      setProfile(p);
      if (p) {
        setKycStatus(p.kycStatus);
        setKycMethod(p.kycMethod);
      }
    } catch (e) {
      console.warn('profile', e);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const sb = supabase;
    // Web: Google-dan qayıdışda ?code=... varsa əvvəlcə sessiyanı tamamla
    completeGoogleRedirect().catch(() => null).then(() => sb.auth.getSession()).then(async ({ data }) => {
      if (!alive) return;
      const u = data.session?.user;
      if (u) {
        setUserId(u.id);
        if (u.phone) setPhone(u.phone.replace(/^\+?994/, ''));
        await refreshProfile();
        loadFavorites().catch(() => undefined);
      }
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') { setUserId(null); setProfile(null); clearFavorites(); }
      if (event === 'SIGNED_IN' && s?.user) {
        setUserId(s.user.id);
        refreshProfile();
        loadFavorites(true).catch(() => undefined);
      }
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [refreshProfile]);

  const value = useMemo<Session>(() => ({
    ready, phone, userId, profile, kycMethod, kycStatus,
    setPhone, setKycMethod, setKycStatus, refreshProfile,
    signIn: (id) => setUserId(id),
    signOut: () => {
      supabase?.auth.signOut();
      setUserId(null); setPhone(null); setProfile(null); setKycMethod(null); setKycStatus('none'); clearFavorites();
    },
  }), [ready, phone, userId, profile, kycMethod, kycStatus, refreshProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession SessionProvider daxilində istifadə olunmalıdır');
  return s;
}
