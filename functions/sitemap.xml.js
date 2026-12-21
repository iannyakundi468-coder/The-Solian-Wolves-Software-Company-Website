import { DOMAIN } from "./_lib/util.js";
import staticPaths from "./_lib/static-urls.js";

// Static pages (written by scripts/build_industries.py) plus every published blog post.
export async function onRequestGet({ env }) {
  const r = await env.DB.prepare("SELECT slug, updated_at FROM posts WHERE status='published' ORDER BY published_at DESC").all();
  const posts = r.results;
  const urls = staticPaths.map((p) => `<url><loc>${DOMAIN}${p}</loc></url>`);
  if (posts.length) urls.push(`<url><loc>${DOMAIN}/blog/</loc></url>`);
  for (const p of posts) urls.push(`<url><loc>${DOMAIN}/blog/${p.slug}/</loc><lastmod>${p.updated_at.slice(0, 10)}</lastmod></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=300" } });
}
