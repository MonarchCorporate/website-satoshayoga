// Backoffice actions on customer balances ("Guthaben"), admins only:
//   adjust          – manual credit (+) or debit (−) with a note
//   refund_booking  – refund a cancelled booking's paid amount as balance
//   refund_order    – refund an order (full or partial amount) as balance
import { __env } from "../../src/fn-env";
import { createClient } from "../../src/supabase-server";
import { walletApply, courseLabel, eur } from "../_shared/wallet.ts";
import { triggerCustomerEmail } from "../_shared/customer-email.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export default (async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const supabaseUrl = __env("SUPABASE_URL")!;
    const userClient = createClient(supabaseUrl, __env("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const admin = createClient(supabaseUrl, __env("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: ud } = await userClient.auth.getUser();
    if (!ud?.user) return json({ error: "Unauthorized" }, 401);
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", ud.user.id);
    if (!(roles ?? []).some((r: any) => r.role === "admin")) return json({ error: "Nur für Admins" }, 403);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");
    // The admin client acts as service role; record who did it in the description instead.
    const byWhom = ud.user.id;

    if (action === "adjust") {
      const amount = Math.round(Number(body.amount) * 100) / 100;
      const note = String(body.note ?? "").trim();
      if (!body.user_id) return json({ error: "user_id fehlt" }, 400);
      if (!Number.isFinite(amount) || amount === 0) return json({ error: "Ungültiger Betrag" }, 400);
      if (!note) return json({ error: "Bitte einen Grund angeben." }, 400);
      const kind = body.kind === "refund" && amount > 0 ? "refund" : "adjustment";
      const r = await walletApply(admin, {
        user_id: body.user_id,
        amount,
        kind,
        description: note,
        idempotency_key: body.request_id ? `adjust-${byWhom}-${body.request_id}` : null,
      });
      if (!r.ok) return json({ error: r.error }, 400);
      if (amount > 0 && !r.duplicate) {
        await notify(admin, body.user_id, amount, note, `wallet-adjust-${body.request_id ?? crypto.randomUUID()}`);
      }
      return json({ ok: true, balance: r.balance });
    }

    if (action === "refund_booking") {
      const { data: b } = await admin
        .from("bookings")
        .select("id, user_id, status, amount_paid, paid_with_card, refunded, courses(title, start_time)")
        .eq("id", body.booking_id)
        .maybeSingle();
      if (!b) return json({ error: "Buchung nicht gefunden" }, 404);
      if (b.status !== "cancelled") return json({ error: "Bitte die Buchung zuerst stornieren." }, 400);
      if (b.refunded) return json({ error: "Diese Buchung wurde bereits erstattet." }, 400);
      if (b.paid_with_card) return json({ error: "Kartenbuchungen werden über die Karte erstattet." }, 400);
      const amount = Math.round(Number(b.amount_paid) * 100) / 100;
      if (!(amount > 0)) return json({ error: "Für diese Buchung wurde nichts bezahlt." }, 400);
      const r = await walletApply(admin, {
        user_id: b.user_id,
        amount,
        kind: "refund",
        description: `Erstattung Stornierung: ${courseLabel((b as any).courses)}`,
        booking_id: b.id,
        idempotency_key: `refund-booking-${b.id}`,
      });
      if (!r.ok) return json({ error: r.error }, 400);
      await admin.from("bookings").update({ refunded: true }).eq("id", b.id);
      if (!r.duplicate) {
        await notify(admin, b.user_id, amount, `Erstattung Stornierung: ${courseLabel((b as any).courses)}`, `wallet-refund-booking-${b.id}`);
      }
      return json({ ok: true, balance: r.balance, amount });
    }

    if (action === "refund_order") {
      const { data: o } = await admin
        .from("orders")
        .select("id, user_id, order_number, status, total")
        .eq("id", body.order_id)
        .maybeSingle();
      if (!o) return json({ error: "Bestellung nicht gefunden" }, 404);
      if (o.status === "refunded") return json({ error: "Diese Bestellung ist bereits erstattet." }, 400);
      if (o.status !== "paid") return json({ error: "Nur bezahlte Bestellungen können erstattet werden." }, 400);
      const total = Math.round(Number(o.total) * 100) / 100;
      const amount = body.amount != null ? Math.round(Number(body.amount) * 100) / 100 : total;
      if (!Number.isFinite(amount) || amount <= 0 || amount > total + 0.001) {
        return json({ error: `Betrag muss zwischen 0,01 € und ${eur(total)} liegen.` }, 400);
      }
      const { data: items } = await admin.from("order_items").select("item_type").eq("order_id", o.id);
      if ((items ?? []).some((i: any) => i.item_type === "wallet_topup")) {
        return json({ error: "Eine Guthaben-Aufladung kann nicht als Guthaben erstattet werden." }, 400);
      }
      const r = await walletApply(admin, {
        user_id: o.user_id,
        amount,
        kind: "refund",
        description: `Erstattung Bestellung ${o.order_number ?? ""}`.trim() + (body.note ? ` – ${String(body.note).trim()}` : ""),
        order_id: o.id,
        idempotency_key: `refund-order-${o.id}`,
      });
      if (!r.ok) return json({ error: r.error }, 400);
      if (!r.duplicate) {
        if (amount >= total - 0.001) await admin.from("orders").update({ status: "refunded" }).eq("id", o.id);
        await notify(admin, o.user_id, amount, `Erstattung Bestellung ${o.order_number ?? ""}`.trim(), `wallet-refund-order-${o.id}`);
      }
      return json({ ok: true, balance: r.balance, amount, duplicate: r.duplicate });
    }

    return json({ error: "Unbekannte Aktion" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

async function notify(admin: any, userId: string, amount: number, reason: string, key: string) {
  try {
    const { data: w } = await admin.from("customer_wallets").select("balance").eq("user_id", userId).maybeSingle();
    await triggerCustomerEmail(admin, {
      user_id: userId,
      trigger_key: "wallet_credited",
      idempotency_key: key,
      data: {
        amount: eur(amount),
        reason,
        balance: eur(Number(w?.balance ?? 0)),
      },
    });
  } catch (_e) {
    // best-effort
  }
}

function json(b: unknown, s = 200) {
  return new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
