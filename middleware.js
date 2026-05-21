/**
 * Vercel Edge Middleware: Markdown for Agents (Accept: text/markdown) on `/`.
 * @see https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/
 */
/** @see https://vercel.com/docs/routing-middleware#matcher */
export const config = {
  matcher: ['/', '/index.html'],
};

export default async function middleware(request) {
  const url = new URL(request.url);
  const accept = request.headers.get('accept') || '';
  const isHome = url.pathname === '/' || url.pathname === '/index.html';
  if (isHome && accept.includes('text/markdown')) {
    const mdUrl = new URL('/home.md', request.url);
    const mdRes = await fetch(mdUrl);
    if (!mdRes.ok) {
      return fetch(request);
    }
    const text = await mdRes.text();
    return new Response(text, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'x-markdown-tokens': 'title,summary,links,headings',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }
  return fetch(request);
}
