import { json, getSession } from "../../_lib/util.js";
export async function onRequestGet({ request, env }) {
  const s = await getSession(request, env);
  return s ? json({ email: s.email }) : json({ error: "Please sign in." }, 401);
}
