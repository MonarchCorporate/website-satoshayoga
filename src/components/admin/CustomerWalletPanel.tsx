import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { CircleHelp, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { WalletHistory, eur, type WalletTx } from "@/components/WalletSection";

/** Backoffice: a customer's balance, history and manual credit/debit (admins only). */
export default function CustomerWalletPanel({ userId }: { userId: string }) {
  const [balance, setBalance] = useState(0);
  const [rows, setRows] = useState<WalletTx[]>([]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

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
  }, [userId, reload]);

  const apply = async (sign: 1 | -1, kind: "refund" | "adjustment") => {
    const value = Math.round(Number(amount.replace(",", ".")) * 100) / 100;
    if (!Number.isFinite(value) || value <= 0) { toast.error("Bitte einen Betrag eingeben."); return; }
    if (!note.trim()) { toast.error("Bitte einen Grund angeben (erscheint im Verlauf der Kundin / des Kunden)."); return; }
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("wallet-admin", {
      body: {
        action: "adjust",
        user_id: userId,
        amount: sign * value,
        kind,
        note: note.trim(),
        request_id: crypto.randomUUID(),
      },
    });
    setBusy(false);
    if (error || (data as any)?.error) {
      toast.error("Fehlgeschlagen: " + ((data as any)?.error ?? error?.message));
      return;
    }
    toast.success(`${sign > 0 ? "Gutgeschrieben" : "Abgezogen"}: ${eur(value)} · neues Guthaben ${eur(Number((data as any).balance))}`);
    setAmount("");
    setNote("");
    setReload((n) => n + 1);
  };

  return (
    <div className="space-y-3">
      <h3 className="font-display text-lg font-semibold flex items-center gap-2">
        <Wallet className="h-4 w-4 text-primary" /> Guthaben
        <Link to="/admin/anleitung/guthaben" className="text-xs font-sans font-normal text-muted-foreground hover:text-primary inline-flex items-center gap-1">
          <CircleHelp className="h-3.5 w-3.5" /> Anleitung
        </Link>
        <span className="ml-auto font-sans text-base text-primary">{eur(balance)}</span>
      </h3>
      <div className="grid gap-2 sm:grid-cols-[8rem_1fr] items-end rounded-md border p-3">
        <div>
          <Label htmlFor="wallet-amount" className="text-xs">Betrag (€)</Label>
          <Input id="wallet-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="z. B. 16" />
        </div>
        <div>
          <Label htmlFor="wallet-note" className="text-xs">Grund (sieht der Kunde im Verlauf)</Label>
          <Input id="wallet-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Erstattung Yin Yoga 12.01." />
        </div>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <Button size="sm" disabled={busy} onClick={() => apply(1, "refund")}>Als Erstattung gutschreiben</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => apply(1, "adjustment")}>Gutschreiben (Korrektur)</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => apply(-1, "adjustment")}>Abziehen</Button>
        </div>
      </div>
      <WalletHistory rows={rows} />
    </div>
  );
}
