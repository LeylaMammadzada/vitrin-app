// Unit testlər backend-siz (mock rejim) işləyir; real rejim ayrıca testdə saxta Supabase ilə yoxlanır.
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/services/supabase', () => ({ isSupabaseConfigured: false, supabase: null }));
