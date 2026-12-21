import { shell, html, esc, fmtDate, DOMAIN } from "../_lib/util.js";

export async function onRequestGet({ env, params }) {
  const p = await env.DB.prepare("SELECT * FROM posts WHERE slug = ?1 AND status='published'").bind(params.slug).first();
  if (!p) return html(shell({ title: "Post not found | The Solian Wolves", desc: "This post could not be found.", path: "/blog/", robots: "noindex", body: `<section class="view on"><div class="wrap"><h1>Post not found</h1><p style="margin-top:24px">That article is not available. <a href="/blog/">See all posts</a>.</p></div></section>` }), 404);
  const desc = p.summary || p.body_html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 155);
  const iso = (s) => String(s).replace(" ", "T") + "Z";
  const ld = JSON.stringify({ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: desc, datePublished: iso(p.published_at), dateModified: iso(p.updated_at), author: { "@type": "Person", name: p.author_name }, publisher: { "@type": "Organization", name: "The Solian Wolves Software Company Limited", logo: { "@type": "ImageObject", url: DOMAIN + "/images/logo-square.png" } }, mainEntityOfPage: `${DOMAIN}/blog/${p.slug}/`, ...(p.cover_url ? { image: DOMAIN + p.cover_url } : {}) });
  const body = `<article class="view on"><div class="wrap narrow">
<p class="note"><a href="/blog/">All posts</a></p>
<h1 style="margin-top:16px;font-size:clamp(2rem,5vw,3.2rem)">${esc(p.title)}</h1>
<p class="note" style="margin:16px 0 32px">${esc(p.author_name)} · ${fmtDate(p.published_at)}</p>
${p.cover_url ? `<img class="photo cover" src="${esc(p.cover_url)}" alt="">` : ""}
<div class="prose">${p.body_html}</div>
<div class="cta"><h2>Want software built around your business?</h2><p>Tell us what slows your team down. We will reply with a clear plan and quote.</p><a class="btn" href="/contact/">Request a quote</a></div>
</div></article>`;
  return html(shell({ title: `${p.title} | The Solian Wolves`, desc, path: `/blog/${p.slug}/`, body, ogImage: p.cover_url || "/images/og.jpg", ogType: "article", ld }), 200, { "cache-control": "public, max-age=0, s-maxage=60" });
}
