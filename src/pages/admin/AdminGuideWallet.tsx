import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Info } from "lucide-react";

const IMG = "/anleitung/guthaben";

function Shot({ file, alt, caption, maxWidth = 720 }: { file: string; alt: string; caption?: string; maxWidth?: number }) {
  return (
    <figure className="my-4">
      <a href={`${IMG}/${file}`} target="_blank" rel="noreferrer" title="In voller Größe öffnen">
        <img
          src={`${IMG}/${file}`}
          alt={alt}
          loading="lazy"
          className="w-full rounded-md border shadow-sm"
          style={{ maxWidth }}
        />
      </a>
      {caption && <figcaption className="mt-2 text-xs text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
        {n}
      </span>
      <div className="pt-0.5">{children}</div>
    </li>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="font-display text-2xl font-semibold mb-3">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
      <Info className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
      <div>{children}</div>
    </div>
  );
}

const TOC = [
  ["ueberblick", "Überblick"],
  ["kunden", "Was Kund:innen sehen"],
  ["automatisch", "Automatische Erstattungen"],
  ["storno", "Stornierte Buchung als Guthaben erstatten"],
  ["bestellung", "Bestellung als Guthaben erstatten"],
  ["manuell", "Guthaben manuell gutschreiben oder abziehen"],
  ["wissen", "Gut zu wissen"],
] as const;

export default function AdminGuideWallet() {
  return (
    <div className="p-6 max-w-4xl">
      <h1 className="font-display text-3xl font-semibold mb-2">Anleitung: Guthaben</h1>
      <p className="text-muted-foreground mb-6">
        So funktioniert das Kundenguthaben – vom Aufladen über das Bezahlen bis zur Rückerstattung durch dich.
      </p>

      <Card className="mb-10">
        <CardContent className="p-4">
          <div className="text-sm font-medium mb-2">Inhalt</div>
          <ol className="list-decimal pl-5 space-y-1 text-sm">
            {TOC.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="text-primary hover:underline">{label}</a>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <div className="space-y-12">
        <Section id="ueberblick" title="1. Überblick">
          <p>
            Jede Kundin und jeder Kunde hat ein eigenes <strong>Guthabenkonto</strong>. Guthaben entsteht auf drei Wegen:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Aufladen</strong> durch die Kund:innen selbst per PayPal (5 € bis 500 €)</li>
            <li><strong>Erstattungen</strong> – automatisch bei rechtzeitiger Stornierung oder durch dich im Backoffice</li>
            <li><strong>Manuelle Gutschrift</strong> durch dich, z. B. als Kulanz</li>
          </ul>
          <p>
            Mit dem Guthaben lassen sich Kurse, 5er-/10er-Karten und Shop-Artikel bezahlen. Jede Bewegung landet mit
            Datum, Grund und neuem Kontostand im Verlauf – sowohl im Kundenbereich als auch bei dir im Kundenprofil.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="secondary">Aufladung</Badge>
            <Badge variant="secondary">Zahlung</Badge>
            <Badge variant="secondary">Erstattung</Badge>
            <Badge variant="secondary">Korrektur</Badge>
            <span className="text-xs text-muted-foreground self-center">= die vier Arten von Bewegungen im Verlauf</span>
          </div>
        </Section>

        <Section id="kunden" title="2. Was Kund:innen sehen">
          <h3 className="font-semibold text-base">Kundenbereich „Mein Guthaben"</h3>
          <p>
            Ganz oben im Kundenbereich (<em>Mein Bereich</em>) stehen das aktuelle Guthaben, die Aufladung per PayPal und
            der komplette Verlauf.
          </p>
          <Shot file="kunde-guthaben.webp" alt="Kundenbereich mit Guthaben, Aufladen und Verlauf" caption="Kundenbereich: Guthaben, Aufladen und Verlauf (Beispieldaten)" />

          <h3 className="font-semibold text-base pt-4">Kurs buchen</h3>
          <p>
            Beim Buchen eines Kurses erscheint „Mit Guthaben bezahlen", sobald Guthaben vorhanden ist. Hat die Kundin eine
            5er-/10er-Karte, steht die Karte weiterhin an erster Stelle. Reicht das Guthaben nicht, ist die Option
            ausgegraut und zeigt einen Hinweis zum Aufladen.
          </p>
          <Shot file="kunde-buchung.webp" alt="Buchungsdialog mit der Zahlungsart Guthaben" caption="Buchungsdialog: Guthaben ist vorausgewählt, wenn es den Preis deckt" maxWidth={480} />

          <h3 className="font-semibold text-base pt-4">Warenkorb / Kasse</h3>
          <p>
            Auch im Warenkorb (z. B. für Karten oder Shop-Artikel) gibt es die Zahlungsart. Angezeigt wird, wie viel
            Guthaben danach übrig bleibt.
          </p>
          <Shot file="kunde-kasse.webp" alt="Kasse mit der Zahlungsart Guthaben" maxWidth={560} />
          <Note>
            Mit Guthaben kann nur bezahlt werden, wenn es den <strong>ganzen</strong> Betrag deckt. Eine Aufteilung
            (Rest per PayPal) gibt es nicht. Online-Videokurse werden weiterhin nur per PayPal bezahlt.
          </Note>
        </Section>

        <Section id="automatisch" title="3. Automatische Erstattungen">
          <p>Hier musst du nichts tun:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Storniert eine Kundin eine <strong>mit Guthaben bezahlte</strong> Buchung mindestens 24 Stunden vor
              Kursbeginn, wird der Betrag sofort ihrem Guthaben gutgeschrieben.
            </li>
            <li>
              Sagst du einen Kurs ab (Kursplanung → Kurs öffnen → „Absagen"), bekommen alle, die mit Guthaben bezahlt haben, den Betrag
              automatisch zurück aufs Guthaben.
            </li>
            <li>Die Kund:innen bekommen dazu die übliche Storno- bzw. Absage-E-Mail mit dem Hinweis auf die Gutschrift.</li>
          </ul>
          <p className="text-muted-foreground">
            PayPal-Zahlungen werden bei einer rechtzeitigen Stornierung wie bisher über PayPal erstattet. Möchtest du
            stattdessen Guthaben geben, nutze die Wege in Abschnitt 4 bis 6.
          </p>
        </Section>

        <Section id="storno" title="4. Stornierte Buchung als Guthaben erstatten">
          <p>
            Für Stornos, bei denen die Erstattung noch offen ist (rotes Feld <em>„Manuell offen"</em>) – oder wenn du aus
            Kulanz auch bei kurzfristiger Absage erstatten möchtest:
          </p>
          <ol className="space-y-2">
            <Step n={1}>Öffne <Link to="/admin/bookings" className="text-primary hover:underline">Buchungen</Link> und wechsle auf den Reiter <strong>Stornos</strong>.</Step>
            <Step n={2}>Klicke in der Zeile der Buchung rechts auf <strong>⋯</strong>.</Step>
            <Step n={3}>Wähle <strong>„Als Guthaben erstatten (Betrag)"</strong> und bestätige.</Step>
          </ol>
          <Shot file="admin-storno.webp" alt="Stornoliste mit geöffnetem Menü Als Guthaben erstatten" maxWidth={860} />
          <p>
            Danach steht in der Spalte Erstattung <strong>„Als Guthaben erstattet"</strong>, die Kundin bekommt die E-Mail
            „Guthaben gutgeschrieben" und sieht die Erstattung in ihrem Verlauf. Eine Buchung kann nur einmal erstattet
            werden.
          </p>
          <Note>
            Die Buchung muss dafür storniert sein. Eine noch aktive Buchung stornierst du zuerst in der Kursplanung beim
            Teilnehmer (Status „Storniert") – sie erscheint dann in den Stornos.
          </Note>
        </Section>

        <Section id="bestellung" title="5. Bestellung als Guthaben erstatten">
          <p>Für bezahlte Bestellungen, z. B. eine gekaufte 5er-Karte oder einen Shop-Artikel:</p>
          <ol className="space-y-2">
            <Step n={1}>Öffne <Link to="/admin/orders" className="text-primary hover:underline">Bestellungen</Link> und klicke bei der Bestellung auf das <strong>Auge</strong>.</Step>
            <Step n={2}>Klicke unten auf <strong>„Als Guthaben erstatten"</strong>.</Step>
            <Step n={3}>Bestätige den vorgeschlagenen Gesamtbetrag – oder trage einen <strong>Teilbetrag</strong> ein.</Step>
          </ol>
          <Shot file="admin-bestellung.webp" alt="Bestelldetails mit dem Button Als Guthaben erstatten" maxWidth={620} />
          <p>
            Bei vollständiger Erstattung wechselt der Status der Bestellung auf <strong>„Erstattet"</strong>. Eine
            Bestellung kann nur einmal als Guthaben erstattet werden.
          </p>
          <Note>
            Wird eine Karte erstattet, bleibt die Karte selbst bestehen. Deaktiviere oder kürze sie bei Bedarf unter{" "}
            <Link to="/admin/cards" className="text-primary hover:underline">Karten</Link>. Eine Guthaben-Aufladung kann
            nicht als Guthaben erstattet werden – hier hilft nur eine Erstattung über PayPal.
          </Note>
        </Section>

        <Section id="manuell" title="6. Guthaben manuell gutschreiben oder abziehen">
          <p>Für alles andere – Kulanz, Kursausfall, Korrekturen – direkt im Kundenprofil:</p>
          <ol className="space-y-2">
            <Step n={1}>Öffne <Link to="/admin/customers" className="text-primary hover:underline">Kunden</Link> und klicke auf die Kundin.</Step>
            <Step n={2}>Trage im Bereich <strong>Guthaben</strong> den Betrag und einen <strong>Grund</strong> ein.</Step>
            <Step n={3}>
              Wähle:
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li><strong>Als Erstattung gutschreiben</strong> – erscheint als „Erstattung" (z. B. Geld zurück für einen Kurs)</li>
                <li><strong>Gutschreiben (Korrektur)</strong> – erscheint als „Korrektur" (z. B. Kulanz, Tippfehler ausgleichen)</li>
                <li><strong>Abziehen</strong> – zieht den Betrag ab (nur bis 0 €)</li>
              </ul>
            </Step>
          </ol>
          <Shot file="admin-kunde.webp" alt="Kundenprofil mit Guthaben, Eingabefeldern und Verlauf" maxWidth={720} />
          <Note>
            Der <strong>Grund</strong> ist Pflicht und für die Kundin im Verlauf sichtbar – formuliere ihn also so, dass
            sie ihn versteht (z. B. „Erstattung Yin Yoga 12.01."). Bei Gutschriften bekommt sie automatisch eine E-Mail.
          </Note>
        </Section>

        <Section id="wissen" title="7. Gut zu wissen">
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Nie im Minus:</strong> Das Guthaben kann nicht unter 0 € fallen – auch nicht, wenn zwei Buchungen gleichzeitig abgeschickt werden.</li>
            <li><strong>Nichts doppelt:</strong> Doppelklicks oder eine wiederholte PayPal-Bestätigung führen nie zu einer doppelten Gutschrift oder Abbuchung.</li>
            <li><strong>Aufladen:</strong> 5 € bis 500 € pro Aufladung, nur per PayPal. Das Guthaben ist sofort nach der Zahlung da.</li>
            <li>
              <strong>Zahlungsart in Listen:</strong> Mit Guthaben bezahlte Buchungen erkennst du an „Kundenguthaben" (Buchungen)
              bzw. „Guthaben" (Teilnehmerliste, Bestellungen, Rechnung).
            </li>
            <li>
              <strong>E-Mail-Vorlage:</strong> Den Text der E-Mail „Guthaben gutgeschrieben" kannst du unter{" "}
              <Link to="/admin/emails" className="text-primary hover:underline">E-Mails</Link> anpassen.
            </li>
            <li>
              <strong>Buchhaltung:</strong> Für eine Aufladung wird eine Rechnung erstellt, für den späteren Kauf mit
              Guthaben ebenfalls (Zahlungsmethode „Guthaben"). Bitte deinem Steuerbüro mitteilen, dass es sich dabei um
              dasselbe Geld handelt.
            </li>
            <li><strong>Rechtliches:</strong> Das Guthaben ist in den AGB nicht geregelt (z. B. Auszahlung, Verfall). Bei Bedarf dort ergänzen.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}
