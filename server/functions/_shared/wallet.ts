// Customer balance ("Guthaben") helpers for the server functions.
// All balance changes go through the wallet_apply RPC (atomic, never below zero, idempotent).

export const WALLET_TOPUP_MIN = 5;
export const WALLET_TOPUP_MAX = 500;

export interface WalletApplyInput {
  user_id: string;
  amount: number; // > 0 credit, < 0 debit
  kind: "topup" | "payment" | "refund" | "adjustment";
  description?: string | null;
  order_id?: string | null;
  booking_id?: string | null;
  idempotency_key?: string | null;
}

export async function walletApply(
  client: any,
  input: WalletApplyInput,
): Promise<{ ok: boolean; balance?: number; duplicate?: boolean; error?: string }> {
  const { data, error } = await client.rpc("wallet_apply", {
    _user_id: input.user_id,
    _amount: Math.round(input.amount * 100) / 100,
    _kind: input.kind,
    _description: input.description ?? null,
    _order_id: input.order_id ?? null,
    _booking_id: input.booking_id ?? null,
    _idempotency_key: input.idempotency_key ?? null,
  });
  if (error) return { ok: false, error: error.message ?? String(error) };
  return { ok: true, balance: Number(data?.balance ?? 0), duplicate: !!data?.duplicate };
}

export async function walletBalance(client: any, userId: string): Promise<number> {
  const { data } = await client.from("customer_wallets").select("balance").eq("user_id", userId).maybeSingle();
  return Number(data?.balance ?? 0);
}

export function eur(n: number): string {
  return `${n.toFixed(2).replace(".", ",")} €`;
}

/** "Yin Yoga am 12.01.2027 18:00" – used in history descriptions. */
export function courseLabel(c: { title?: string | null; start_time?: string | null } | null | undefined): string {
  if (!c) return "Kurs";
  if (!c.start_time) return c.title ?? "Kurs";
  const d = new Date(c.start_time);
  const s = d.toLocaleString("de-DE", {
    timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
  return `${c.title ?? "Kurs"} am ${s.replace(",", "")}`;
}
