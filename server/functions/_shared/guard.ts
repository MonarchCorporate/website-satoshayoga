// Access checks for server functions that must not be callable by anonymous visitors.
import { __env } from "../../src/fn-env";
import { createClient } from "../../src/supabase-server";

export type Caller = { service: true; userId: null; isAdmin: true } | { service: false; userId: string; isAdmin: boolean };

function bearer(req: Request) {
  const h = req.headers.get("Authorization") ?? "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}

/** Who is calling: the server itself (service key), a logged-in user, or nobody (null). */
export async function getCaller(req: Request): Promise<Caller | null> {
  const token = bearer(req);
  if (!token) return null;
  if (token === __env("SUPABASE_SERVICE_ROLE_KEY")) return { service: true, userId: null, isAdmin: true };
  const admin = createClient(__env("SUPABASE_URL")!, __env("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  const { data: role } = await admin.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin").maybeSingle();
  return { service: false, userId: data.user.id, isAdmin: !!role };
}

const deny = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" },
  });

/** Returns a 401/403 response unless the caller is the server itself or an admin. */
export async function requireServiceOrAdmin(req: Request): Promise<Response | null> {
  const c = await getCaller(req);
  if (!c) return deny(401, "Unauthorized");
  if (!c.isAdmin) return deny(403, "Forbidden");
  return null;
}

export { deny };
