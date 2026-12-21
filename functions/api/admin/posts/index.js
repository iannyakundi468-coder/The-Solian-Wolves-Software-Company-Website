import { json, requireAdmin, sanitizeHtml, slugify, nameFromEmail } from "../../../_lib/util.js";

export async function onRequestGet({ request, env }) {
  const a = await requireAdmin(request, env); if (a.error) return a.error;
  const r = await env.DB.prepare("SELECT id, slug, title, status, author_name, author_email, updated_at, published_at FROM posts ORDER BY updated_at DESC LIMIT 300").all();
  return json({ posts: r.results });
}

export function readPost(b, email) {
  const title = String(b.title || "").trim().slice(0, 150);
  if (!title) return { error: "Please give the post a title." };
  const cover = String(b.cover_url || "").trim();
  if (cover && !/^\/img\/[a-f0-9]{24}$/.test(cover)) return { error: "Invalid cover picture." };
  const status = b.status === "published" ? "published" : "draft";
  const body_html = sanitizeHtml(b.body_html);
  if (status === "published" && body_html.replace(/<[^>]*>/g, "").trim().length < 20 && !/<img/.test(body_html)) return { error: "Please write something in the post before publishing." };
  return { post: { title, summary: String(b.summary || "").trim().slice(0, 300), body_html, cover_url: cover, status, author_name: String(b.author_name || "").trim().slice(0, 80) || nameFromEmail(email) } };
}

export async function uniqueSlug(env, title, exceptId = 0) {
  const base = slugify(title); let slug = base, i = 2;
  while (await env.DB.prepare("SELECT id FROM posts WHERE slug = ?1 AND id != ?2").bind(slug, exceptId).first()) slug = `${base.slice(0, 66)}-${i++}`;
  return slug;
}

export async function onRequestPost({ request, env }) {
  const a = await requireAdmin(request, env, true); if (a.error) return a.error;
  let b; try { b = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const r = readPost(b, a.session.email); if (r.error) return json({ error: r.error }, 400);
  const p = r.post, slug = await uniqueSlug(env, p.title);
  const res = await env.DB.prepare(
    `INSERT INTO posts (slug,title,summary,body_html,cover_url,author_name,author_email,status,published_at)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8, CASE WHEN ?8='published' THEN datetime('now') END)`
  ).bind(slug, p.title, p.summary, p.body_html, p.cover_url, p.author_name, a.session.email, p.status).run();
  return json({ ok: true, id: res.meta.last_row_id, slug });
}
