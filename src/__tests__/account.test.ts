// Hesabı silmə: RPC nəticələrinin və xətaların xəritələməsi (App Store 5.1.1(v))
import { deleteMyAccount } from '@/services/account';

const mockRpc = jest.fn();
const mockSignOut = jest.fn().mockResolvedValue({});

jest.mock('@/services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { rpc: (...a: unknown[]) => mockRpc(...a), auth: { signOut: () => mockSignOut() } },
}));

describe('deleteMyAccount', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([['deleted'], ['anonymized']])('%s → ok və çıxış', async (mode) => {
    mockRpc.mockResolvedValue({ data: mode, error: null });
    await expect(deleteMyAccount()).resolves.toEqual({ ok: true, mode });
    expect(mockRpc).toHaveBeenCalledWith('delete_my_account');
    expect(mockSignOut).toHaveBeenCalled();
  });

  it.each([
    ['active_orders', 'active_orders'],
    ['not_authenticated', 'not_authenticated'],
    ['something else', 'network'],
  ])('xəta "%s" → %s, çıxış edilmir', async (message, expected) => {
    mockRpc.mockResolvedValue({ data: null, error: { message } });
    await expect(deleteMyAccount()).resolves.toEqual({ ok: false, error: expected });
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('şəbəkə istisnasını tutur', async () => {
    mockRpc.mockRejectedValue(new Error('Network request failed'));
    await expect(deleteMyAccount()).resolves.toEqual({ ok: false, error: 'network' });
  });
});
