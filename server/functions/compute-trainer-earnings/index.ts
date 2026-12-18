// Ported from supabase/functions (Deno) by scripts/port_functions.py
import { __env } from "../../src/fn-env";
import { getCaller, deny } from "../_shared/guard.ts";
import { createClient } from "../../src/supabase-server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export default (async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = __env("SUPABASE_URL")!;
    const svc = __env("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, svc);

    const caller = await getCaller(req);
    if (!caller) return deny(401, "Unauthorized");
    const body = await req.json().catch(() => ({}));
    let trainerId: string | undefined = body.trainer_id;
    // Trainers may only recompute their own earnings.
    if (!caller.isAdmin) {
      const { data: own } = await admin.from("trainers").select("id").eq("user_id", caller.userId).maybeSingle();
      if (!own) return deny(403, "Forbidden");
      trainerId = own.id;
    }

    // Find courses that ended in the past, are not cancelled, and have an instructor
    let q = admin
      .from("courses")
      .select("id, instructor_id, end_time, course_type_id")
      .eq("is_cancelled", false)
      .lt("end_time", new Date().toISOString())
      .not("instructor_id", "is", null);
    if (trainerId) q = q.eq("instructor_id", trainerId);
    const { data: courses, error } = await q;
    if (error) return json({ error: error.message }, 500);

    let created = 0;
    for (const c of courses ?? []) {
      // Skip if earnings row already exists for this trainer/course
      const { data: existing } = await admin
        .from("trainer_earnings")
        .select("id, status, participants_count, amount, tier_id")
        .eq("trainer_id", c.instructor_id)
        .eq("course_id", c.id)
        .maybeSingle();
      if (existing && existing.status !== "pending") continue;

      // Count confirmed bookings
      const { count } = await admin
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("course_id", c.id)
        .eq("status", "confirmed");
      const participants = count ?? 0;

      // Find tier
      const { data: tier } = await admin
        .from("trainer_compensation_tiers")
        .select("id, amount, min_participants, max_participants")
        .eq("trainer_id", c.instructor_id)
        .eq("course_type_id", c.course_type_id)
        .lte("min_participants", participants)
        .gte("max_participants", participants)
        .order("amount", { ascending: false })
        .limit(1)
        .maybeSingle();
      const amount = tier?.amount ?? 0;
      const tierId = tier?.id ?? null;

      if (existing) {
        await admin.from("trainer_earnings").update({
          participants_count: participants,
          tier_id: tierId,
          amount,
        }).eq("id", existing.id);
      } else {
        await admin.from("trainer_earnings").insert({
          trainer_id: c.instructor_id,
          course_id: c.id,
          course_date: c.end_time,
          participants_count: participants,
          tier_id: tierId,
          amount,
          status: "pending",
        });
        created++;
      }
    }

    return json({ ok: true, created, scanned: courses?.length ?? 0 });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

function json(b: unknown, s = 200) {
  return new Response(JSON.stringify(b), {
    status: s,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
