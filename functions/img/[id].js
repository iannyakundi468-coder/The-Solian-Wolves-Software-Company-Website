export async function onRequestGet({ env, params }) {
  if (!/^[a-f0-9]{24}$/.test(params.id)) return new Response("Not found", { status: 404 });
  const row = await env.DB.prepare("SELECT content_type, data FROM images WHERE id = ?1").bind(params.id).first();
  if (!row) return new Response("Not found", { status: 404 });
  const bin = atob(row.data), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { "content-type": row.content_type, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
