// One-off security audit at startup: logs counts and record IDs (no personal data) of rows
// that could only have been created through the access holes closed on 2026-12-18
// (customers writing bookings/cards/orders directly). Read-only.
import { pool } from "./db";

async function rows(sql: string): Promise<any[]> {
  try {
    const [r] = (await pool.query(sql)) as any;
    return r as any[];
  } catch (e) {
    return [{ error: (e as Error).message }];
  }
}

export async function securityAudit() {
  const checks: Record<string, string> = {
    bookings_paid_more_than_price: `SELECT b.id, b.payment_method, b.amount_paid, c.price, b.status, b.created_at
      FROM bookings b JOIN courses c ON c.id = b.course_id
      WHERE b.amount_paid > c.price + 0.01 ORDER BY b.created_at DESC LIMIT 50`,
    customer_bookings_without_order_or_card: `SELECT b.id, b.payment_method, b.amount_paid, b.status, b.created_at
      FROM bookings b
      WHERE b.created_at > '2026-11-01' AND b.payment_method IN ('wallet','paypal')
        AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = b.user_id AND o.status IN ('paid','refunded','partially_refunded')
                        AND ABS(TIMESTAMPDIFF(SECOND, o.created_at, b.created_at)) < 3600)
      ORDER BY b.created_at DESC LIMIT 50`,
    wallet_by_kind: `SELECT kind, COUNT(*) n, SUM(amount) total, SUM(created_by IS NULL) by_system FROM wallet_transactions GROUP BY kind`,
    wallet_refunds_by_system: `SELECT t.id, t.amount, t.booking_id, t.order_id, t.created_at FROM wallet_transactions t
      WHERE t.kind = 'refund' AND t.created_by IS NULL ORDER BY t.created_at DESC LIMIT 50`,
    wallet_balances_over_100: `SELECT user_id, balance FROM customer_wallets WHERE balance > 100`,
    cards_unusual_credits: `SELECT id, card_type, total_credits, remaining_credits, created_at FROM class_cards
      WHERE remaining_credits > total_credits OR total_credits > 20 ORDER BY created_at DESC LIMIT 50`,
    cards_without_order: `SELECT cc.id, cc.card_type, cc.total_credits, cc.created_at FROM class_cards cc
      WHERE cc.created_at > '2026-11-01' AND NOT EXISTS (
        SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id
        WHERE o.user_id = cc.user_id AND oi.item_type = 'class_card' AND ABS(TIMESTAMPDIFF(SECOND, o.created_at, cc.created_at)) < 86400)
      ORDER BY cc.created_at DESC LIMIT 50`,
    orders_odd_number: `SELECT id, order_number, status, total, created_at FROM orders
      WHERE order_number NOT REGEXP '^[0-9]{4}-[0-9]{4,}$' ORDER BY created_at DESC LIMIT 50`,
    paypal_id_used_twice: `SELECT payment_id, COUNT(*) n FROM orders WHERE payment_id IS NOT NULL AND status IN ('paid','refunded','partially_refunded')
      GROUP BY payment_id HAVING n > 1`,
    orders_items_worth_more: `SELECT o.id, o.total, o.discount_amount, SUM(oi.line_total) items FROM orders o JOIN order_items oi ON oi.order_id = o.id
      WHERE o.status = 'paid' GROUP BY o.id HAVING items - COALESCE(o.discount_amount,0) > o.total + 0.01 LIMIT 50`,
    video_access_without_payment: `SELECT a.id, a.access_type, a.status, a.created_at FROM video_course_access a
      WHERE a.status = 'active' AND NOT EXISTS (SELECT 1 FROM video_course_payments p WHERE p.access_id = a.id) LIMIT 50`,
    trainer_payouts_all: `SELECT id, trainer_id, total, status, requested_at FROM trainer_payouts ORDER BY requested_at DESC LIMIT 20`,
    payment_settings: `SELECT provider, is_active, mode, webhook_id IS NOT NULL AND webhook_id <> '' AS has_webhook FROM payment_settings`,
    guest_profiles: `SELECT COUNT(*) n FROM profiles WHERE is_guest = 1`,
    xss_in_logs: `SELECT id, trigger_key, created_at FROM email_send_log WHERE body_html REGEXP '<script|onerror=|onload=|javascript:' LIMIT 20`,
    html_uploads: `SELECT bucket_id, name, created_at FROM storage_objects
      WHERE JSON_UNQUOTE(JSON_EXTRACT(metadata,'$.mimetype')) NOT REGEXP '^(image/|application/pdf|video/|audio/)' LIMIT 20`,
  };
  for (const [name, sql] of Object.entries(checks)) {
    const r = await rows(sql);
    console.log(`[audit] ${name}: ${r.length} ${JSON.stringify(r).slice(0, 3000)}`);
  }
}
