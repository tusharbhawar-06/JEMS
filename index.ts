// Supabase Edge Function: manage-user
// Only an admin can call it. It creates a login for a student or teacher, or resets a password.
//
// Call it from the app like this:
//   const { data } = await supabase.functions.invoke('manage-user', {
//     body: { action: 'create', role: 'student', code: 'JEMS1001' }
//   })
//   -> { code: 'JEMS1001', password: 'k7m2xq9a' }   (show it once to the admin)
//   body: { action: 'reset', code: 'JEMS1001' } resets the password.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const EMAIL_DOMAIN = "jems.school"; // user id JEMS1001 becomes jems1001@jems.school
const emailFor = (code: string) => `${code.toLowerCase()}@${EMAIL_DOMAIN}`;

function newPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((x) => chars[x % chars.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Who is calling?
  const caller = createClient(url, anon, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await caller.auth.getUser();
  if (!user) return json({ error: "Please sign in" }, 401);

  const admin = createClient(url, service);
  const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (me?.role !== "admin") return json({ error: "Only the admin can do this" }, 403);

  let body: { action?: string; role?: string; code?: string };
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const code = (body.code ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return json({ error: "Invalid ID" }, 400);

  const password = newPassword();

  if (body.action === "reset") {
    const { data: p } = await admin.from("profiles").select("id").eq("user_code", code).maybeSingle();
    if (!p) return json({ error: "No login exists for this ID yet. Use create." }, 404);
    const { error } = await admin.auth.admin.updateUserById(p.id, { password });
    if (error) return json({ error: error.message }, 400);
    return json({ code, password });
  }

  if (body.action === "create") {
    const table = body.role === "teacher" ? "staff" : body.role === "student" ? "students" : null;
    if (!table) return json({ error: "Role must be student or teacher" }, 400);

    const { data: rec } = await admin.from(table).select("id, full_name, user_id").eq("code", code).maybeSingle();
    if (!rec) return json({ error: `No ${body.role} with ID ${code}. Add the record first.` }, 404);
    if (rec.user_id) return json({ error: "A login already exists. Use reset." }, 409);

    const { data: created, error } = await admin.auth.admin.createUser({
      email: emailFor(code), password, email_confirm: true,
    });
    if (error || !created.user) return json({ error: error?.message ?? "Could not create login" }, 400);

    const uid = created.user.id;
    const { error: e2 } = await admin.from("profiles").insert({
      id: uid, user_code: code, role: body.role, full_name: rec.full_name,
    });
    if (e2) { await admin.auth.admin.deleteUser(uid); return json({ error: e2.message }, 400); }
    await admin.from(table).update({ user_id: uid }).eq("id", rec.id);
    return json({ code, password });
  }

  return json({ error: "Unknown action" }, 400);
});
