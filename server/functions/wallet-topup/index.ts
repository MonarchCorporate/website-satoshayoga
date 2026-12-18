// Customer tops up their balance ("Guthaben aufladen") via PayPal.
// Creates a pending order with one "wallet_topup" position; the balance is credited in
// fulfillPaypalOrder once PayPal has captured the payment (capture or reconcile, idempotent).
import { __env } from "../../src/fn-env";
import { createClient } from "../../src/supabase-server";
import { getPaypalAccessToken, loadPaypalConfig, paypalBaseUrl } from "../_shared/paypal.ts";
import { WALLET_TOPUP_MAX, WALLET_TOPUP_MIN, eur } from "../_shared/wallet.ts";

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
    const user = ud.user;

    const body = await req.json().catch(() => ({}));
    const amount = Math.round(Number(body.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount < WALLET_TOPUP_MIN || amount > WALLET_TOPUP_MAX) {
      return json({ error: `Bitte einen Betrag zwischen ${eur(WALLET_TOPUP_MIN)} und ${eur(WALLET_TOPUP_MAX)} wählen.` }, 400);
    }
    const return_url: string = body.return_url;
    const cancel_url: string = body.cancel_url;
    if (!return_url || !cancel_url) return json({ error: "return_url and cancel_url required" }, 400);

    const { data: profile } = await admin
      .from("profiles")
      .select("first_name, last_name, phone, street, postal_code, city, country, email")
      .eq("user_id", user.id)
      .maybeSingle();

    const name = `Guthaben-Aufladung ${eur(amount)}`;
    const cfg = await loadPaypalConfig(admin);
    const accessToken = await getPaypalAccessToken(cfg);
    const ppRes = await fetch(`${paypalBaseUrl(cfg.mode)}/v2/checkout/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{ amount: { currency_code: "EUR", value: amount.toFixed(2) }, description: name }],
        application_context: { brand_name: "Santosha Yoga", user_action: "PAY_NOW", return_url, cancel_url },
      }),
    });
    const ppData = await ppRes.json();
    if (!ppRes.ok) return json({ error: "PayPal order creation failed", details: ppData }, 500);
    const approve = (ppData.links ?? []).find((l: any) => l.rel === "approve");
    if (!approve) return json({ error: "PayPal approve link missing" }, 500);

    const { data: order, error: orderErr } = await admin
      .from("orders")
      .insert({
        user_id: user.id,
        status: "pending",
        subtotal: amount.toFixed(2),
        tax_total: "0.00",
        total: amount.toFixed(2),
        payment_method: "paypal",
        payment_id: ppData.id,
        discount_amount: "0.00",
        billing_first_name: profile?.first_name ?? null,
        billing_last_name: profile?.last_name ?? null,
        billing_email: profile?.email ?? user.email,
        billing_phone: profile?.phone ?? null,
        billing_street: profile?.street ?? null,
        billing_postal_code: profile?.postal_code ?? null,
        billing_city: profile?.city ?? null,
        billing_country: profile?.country ?? "Deutschland",
      })
      .select()
      .single();
    if (orderErr || !order) return json({ error: orderErr?.message ?? "Order failed" }, 500);
    const { error: itemErr } = await admin.from("order_items").insert({
      order_id: order.id,
      item_type: "wallet_topup",
      name,
      description: "Aufladung des Kundenkontos",
      quantity: 1,
      unit_price: amount,
      tax_rate: 0,
      line_total: amount,
    });
    if (itemErr) return json({ error: itemErr.message }, 500);

    return json({ order_id: order.id, paypal_order_id: ppData.id, approve_url: approve.href });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

function json(b: unknown, s = 200) {
  return new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
