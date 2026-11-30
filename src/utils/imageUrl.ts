/**
 * Uzaq şəkil URL-ni Android üçün təhlükəsiz formata salır.
 * Unsplash `auto=format` brauzerin Accept başlığına görə AVIF qaytara bilir; Android-in şəkil
 * kitabxanası (Fresco) AVIF-i açmır və şəkil boş qalır. JPEG-ə məcbur edirik.
 */
export function safeImageUrl(uri?: string | null): string | undefined {
  if (!uri) return undefined;
  if (uri.includes('images.unsplash.com')) {
    return uri.replace(/([?&])auto=format(&|$)/, '$1').replace(/[?&]$/, '').replace(/([?&])fm=[a-z]+/, '$1')
      .replace(/\?$/, '') + (uri.includes('?') ? '&fm=jpg' : '?fm=jpg');
  }
  return uri;
}
