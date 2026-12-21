import { shell, html, esc, fmtDate } from "../_lib/util.js";

export async function onRequestGet({ env }) {
  const r = await env.DB.prepare("SELECT slug, title, summary, cover_url, author_name, published_at FROM posts WHERE status='published' ORDER BY published_at DESC LIMIT 100").all();
  const posts = r.results;
  const cards = posts.map((p) => `<a class="post-card" href="/blog/${p.slug}/">${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="" loading="lazy">` : ""}<div><h3>${esc(p.title)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ""}<span class="note">${esc(p.author_name)} · ${fmtDate(p.published_at)}</span></div></a>`).join("");
  const body = `<section class="view on"><div class="wrap">
<h1>Notes from the pack</h1>
<p style="margin:24px 0 8px;color:var(--mut)">Practical ideas on ERP, business software and getting rid of paperwork.</p>
${posts.length ? `<div class="grid posts">${cards}</div>` : `<p class="note" style="margin-top:32px">Our first articles are on the way. Check back soon.</p>`}
</div></section>`;
  return html(shell({ title: "Blog | The Solian Wolves", desc: "Practical ideas on ERP, business software and moving from paperwork and spreadsheets to systems that work, from The Solian Wolves in Kenya.", path: "/blog/", body, robots: posts.length ? "" : "noindex" }), 200, { "cache-control": "public, max-age=0, s-maxage=60" });
}
