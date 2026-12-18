// Ported from supabase/functions (Deno) by scripts/port_functions.py
import { __env } from "../../src/fn-env";
import { createClient } from "../../src/supabase-server";
import { getPaypalAccessToken, loadPaypalConfig, paypalBaseUrl } from "../_shared/paypal.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export default (async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const admin = createClient(
      __env("SUPABASE_URL")!,
      __env("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const evt = await req.json();
    const type = evt?.event_type as string;
    const resource = evt?.resource ?? {};
    // Nothing from the request body is trusted (the webhook has no signature check):
    // the subscription is fetched from PayPal and only its real state is applied.
    const subId = String(
      (type ?? "").startsWith("BILLING.SUBSCRIPTION.") ? resource?.id ?? "" : resource?.billing_agreement_id ?? "",
    );
    if (!/^I-[A-Z0-9]{6,40}$/.test(subId)) return json({ ok: true, ignored: type ?? null });

    const cfg = await loadPaypalConfig(admin);
    const token = await getPaypalAccessToken(cfg);
    const r = await fetch(`${paypalBaseUrl(cfg.mode)}/v1/billing/subscriptions/${subId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return json({ ok: true, note: "subscription not found at PayPal" });
    const sub = await r.json();

    let access: any = null;
    {
      const { data } = await admin
        .from("video_course_access")
        .select("*, video_courses(grace_days)")
        .eq("paypal_subscription_id", subId)
        .maybeSingle();
      access = data;
    }
    if (!access) {
      const parts = String(sub?.custom_id ?? "").split(":");
      if (parts[0] === "videocourse" && parts[1] && parts[2]) {
        const { data } = await admin
          .from("video_course_access")
          .select("*, video_courses(grace_days)")
          .eq("user_id", parts[2]).eq("course_id", parts[1]).maybeSingle();
        // Only take over a row that is not bound to another subscription
        if (data && (!data.paypal_subscription_id || data.paypal_subscription_id === subId)) access = data;
      }
    }
    if (!access) return json({ ok: true, note: "no access" });

    const graceDays = access.video_courses?.grace_days ?? 7;
    const updates: Record<string, any> = {};
    const lastPay = sub?.billing_info?.last_payment ?? null;
    const paymentLog: any = {
      access_id: access.id, user_id: access.user_id, course_id: access.course_id,
      provider_event_id: evt?.id ?? null,
      currency: lastPay?.amount?.currency_code ?? "EUR",
      raw_payload: { event_type: type, event_id: evt?.id ?? null, subscription: sub },
    };

    switch (sub?.status) {
      case "ACTIVE": {
        updates.status = "active";
        updates.grace_until = null;
        updates.paypal_subscription_id = subId;
        if (lastPay?.time) updates.last_payment_at = lastPay.time;
        if (sub?.billing_info?.next_billing_time) updates.current_period_end = sub.billing_info.next_billing_time;
        if (type === "PAYMENT.SALE.COMPLETED") {
          paymentLog.event_type = "renewal";
          paymentLog.amount = Number(lastPay?.amount?.value ?? 0);
        }
        break;
      }
      case "SUSPENDED": {
        if (access.status !== "grace") {
          updates.status = "grace";
          updates.grace_until = new Date(Date.now() + graceDays * 86400000).toISOString();
          paymentLog.event_type = "failed";
          paymentLog.amount = 0;
        }
        break;
      }
      case "CANCELLED": {
        updates.status = "cancelled";
        updates.cancelled_at = new Date().toISOString();
        break;
      }
      case "EXPIRED": {
        updates.status = "expired";
        break;
      }
      default:
        return json({ ok: true, ignored: sub?.status ?? null });
    }

    if (Object.keys(updates).length > 0) {
      await admin.from("video_course_access").update(updates).eq("id", access.id);
    }
    if (paymentLog.event_type) {
      await admin.from("video_course_payments").insert(paymentLog);
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
