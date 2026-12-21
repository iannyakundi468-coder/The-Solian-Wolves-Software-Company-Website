import { json, requireAdmin, randomHex } from "../../_lib/util.js";

const type = (b) =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "image/jpeg" :
  b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? "image/png" :
  b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 ? "image/webp" : null;

export async function onRequestPost({ request, env }) {
  const a = await requireAdmin(request, env, true); if (a.error) return a.error;
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length || buf.length > 1200000) return json({ error: "The picture is too large. Please use one under 1 MB." }, 400);
  const ct = type(buf); if (!ct) return json({ error: "Please upload a JPG, PNG or WebP picture." }, 400);
  let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
  const id = randomHex(12);
  await env.DB.prepare("INSERT INTO images (id, content_type, data, uploader) VALUES (?1,?2,?3,?4)").bind(id, ct, btoa(bin), a.session.email).run();
  return json({ ok: true, url: `/img/${id}` });
}
