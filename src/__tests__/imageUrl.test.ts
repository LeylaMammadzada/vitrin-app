import { safeImageUrl } from '@/utils/imageUrl';
it('unsplash jpg', () => {
  expect(safeImageUrl('https://images.unsplash.com/photo-1?w=1000&q=80&auto=format&fit=crop')).toBe('https://images.unsplash.com/photo-1?w=1000&q=80&fit=crop&fm=jpg');
  expect(safeImageUrl('https://x.supabase.co/a.jpg')).toBe('https://x.supabase.co/a.jpg');
  expect(safeImageUrl(null)).toBeUndefined();
});
