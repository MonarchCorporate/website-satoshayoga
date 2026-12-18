import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { toast } from "sonner";
import { Loader2, Wallet } from "lucide-react";

export interface WalletTx {
  id: string;
  amount: number;
  balance_after: number;
  kind: "topup" | "payment" | "refund" | "adjustment";
  description: string | null;
  created_at: string;
}

export const WALLET_KIND_LABEL: Record<string, string> = {
  topup: "Aufladung",
  payment: "Zahlung",
  refund: "Erstattung",
  adjustment: "Korrektur",
};

export const eur = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;

const PRESETS = [20, 50, 100];
const MIN = 5;
const MAX = 500;

/** Balance history table, shared by the customer area and the backoffice. */
export function WalletHistory({ rows }: { rows: WalletTx[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Noch keine Bewegungen.</p>;
  }
  return (
    <div className="divide-y rounded-md border">
      {rows.map((t) => (
        <div key={t.id} className="flex items-start justify-between gap-3 p-3 text-sm">
          <div className="min-w-0">
            <div className="font-medium">
              {WALLET_KIND_LABEL[t.kind] ?? t.kind}
              <span className="ml-2 font-normal text-muted-foreground">
                {format(parseISO(t.created_at), "d. MMM yyyy · HH:mm", { locale: de })}
              </span>
            </div>
            {t.description && <div className="text-muted-foreground break-words">{t.description}</div>}
          </div>
          <div className="text-right shrink-0">
            <div className={Number(t.amount) < 0 ? "font-semibold" : "font-semibold text-primary"}>
              {Number(t.amount) > 0 ? "+" : "−"}
              {eur(Math.abs(Number(t.amount)))}
            </div>
            <div className="text-xs text-muted-foreground">Stand {eur(Number(t.balance_after))}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function WalletSection({ userId, refreshKey = 0 }: { userId: string; refreshKey?: number }) {
  const [balance, setBalance] = useState(0);
  const [rows, setRows] = useState<WalletTx[]>([]);
  const [amount, setAmount] = useState("50");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [w, tx] = await Promise.all([
        supabase.from("customer_wallets").select("balance").eq("user_id", userId).maybeSingle(),
        supabase
          .from("wallet_transactions")
          .select("id, amount, balance_after, kind, description, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
      ]);
      setBalance(Number((w.data as any)?.balance ?? 0));
      setRows(((tx.data as any[]) ?? []) as WalletTx[]);
    })();
  }, [userId, refreshKey]);

  const topUp = async () => {
    const value = Math.round(Number(amount.replace(",", ".")) * 100) / 100;
    if (!Number.isFinite(value) || value < MIN || value > MAX) {
      toast.error(`Bitte einen Betrag zwischen ${MIN} € und ${MAX} € eingeben.`);
      return;
    }
    setBusy(true);
    const origin = window.location.origin;
    const { data, error } = await supabase.functions.invoke("wallet-topup", {
      body: {
        amount: value,
        return_url: `${origin}/checkout/return?topup=1`,
        cancel_url: `${origin}/dashboard`,
      },
    });
    if (error || !(data as any)?.approve_url) {
      setBusy(false);
      toast.error("Aufladen nicht möglich: " + ((data as any)?.error ?? error?.message ?? "Unbekannter Fehler"));
      return;
    }
    window.location.href = (data as any).approve_url;
  };

  return (
    <section className="mb-10">
      <h2 className="font-display text-2xl mb-4 flex items-center gap-2">
        <Wallet className="h-5 w-5 text-primary" />
        Mein Guthaben
      </h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="text-sm text-muted-foreground">Aktuelles Guthaben</div>
              <div className="font-display text-3xl font-semibold text-primary">{eur(balance)}</div>
            </div>
            <p className="text-xs text-muted-foreground max-w-xs">
              Mit deinem Guthaben bezahlst du Kurse, Karten und Shop-Artikel. Wähle dazu beim Buchen „Mit Guthaben bezahlen".
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Guthaben aufladen (per PayPal)</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Button
                  key={p}
                  type="button"
                  size="sm"
                  variant={amount === String(p) ? "default" : "outline"}
                  onClick={() => setAmount(String(p))}
                >
                  {p} €
                </Button>
              ))}
              <div className="flex items-center gap-1">
                <Input
                  aria-label="Betrag in Euro"
                  inputMode="decimal"
                  className="h-9 w-24"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <span className="text-sm text-muted-foreground">€</span>
              </div>
              <Button size="sm" onClick={topUp} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aufladen"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Zwischen {MIN} € und {MAX} €. Das Guthaben ist sofort nach der Zahlung verfügbar.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Verlauf</div>
            <WalletHistory rows={rows} />
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
