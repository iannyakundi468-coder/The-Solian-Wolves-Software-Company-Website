import { json, requireAdmin } from "../../../_lib/util.js";
import { readPost, uniqueSlug } from "./index.js";

const getPost = (env, id) => env.DB.prepare("SELECT * FROM posts WHERE id = ?1").bind(id).first();

export async function onRequestGet({ request, env, params }) {
  const a = await requireAdmin(request, env); if (a.error) return a.error;
  const p = await getPost(env, Number(params.id));
  return p ? json({ post: p }) : json({ error: "Post not found." }, 404);
}

export async function onRequestPut({ request, env, params }) {
  const a = await requireAdmin(request, env, true); if (a.error) return a.error;
  const id = Number(params.id), old = await getPost(env, id);
  if (!old) return json({ error: "Post not found." }, 404);
  let b; try { b = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const r = readPost(b, a.session.email); if (r.error) return json({ error: r.error }, 400);
  const p = r.post;
  // The address of a post never changes once it has been published.
  const slug = old.published_at ? old.slug : await uniqueSlug(env, p.title, id);
  await env.DB.prepare(
    `UPDATE posts SET slug=?1,title=?2,summary=?3,body_html=?4,cover_url=?5,author_name=?6,status=?7,updated_at=datetime('now'),
     published_at = CASE WHEN ?7='published' AND published_at IS NULL THEN datetime('now') ELSE published_at END WHERE id=?8`
  ).bind(slug, p.title, p.summary, p.body_html, p.cover_url, p.author_name, p.status, id).run();
  return json({ ok: true, id, slug });
}

export async function onRequestDelete({ request, env, params }) {
  const a = await requireAdmin(request, env, true); if (a.error) return a.error;
  const id = Number(params.id), old = await getPost(env, id);
  if (!old) return json({ error: "Post not found." }, 404);
  if (old.author_email !== a.session.email) return json({ error: "Only the author can delete a post. You can unpublish it instead." }, 403);
  await env.DB.prepare("DELETE FROM posts WHERE id = ?1").bind(id).run();
  return json({ ok: true });
}
