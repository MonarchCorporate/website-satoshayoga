import { useEffect } from "react";

export default function AGB() {
  useEffect(() => {
    document.title = "AGB – Santosha Yoga by Tessa";
    const meta = document.querySelector('meta[name="description"]');
    const desc = "Allgemeine Geschäftsbedingungen von Santosha Yoga by Tessa.";
    if (meta) meta.setAttribute("content", desc);
    else {
      const m = document.createElement("meta");
      m.name = "description";
      m.content = desc;
      document.head.appendChild(m);
    }
  }, []);

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section>
      <h2 className="font-display text-2xl text-[hsl(var(--primary))] mb-3">{title}</h2>
      <div className="text-[hsl(var(--muted-foreground))] space-y-2">{children}</div>
    </section>
  );

  const P = ({ children }: { children: React.ReactNode }) => <p>{children}</p>;

  return (
    <main className="min-h-screen bg-[hsl(var(--background))] py-16 md:py-24">
      <div className="container mx-auto px-4 max-w-3xl">
        <h1 className="font-display text-4xl md:text-5xl text-[hsl(var(--foreground))] mb-4">
          Allgemeine Geschäftsbedingungen (AGB)
        </h1>
        <address className="not-italic text-[hsl(var(--muted-foreground))] mb-12">
          Santosha Yoga by Tessa<br />
          Inhaberin: Tessa Ratke<br />
          Querweg 12, 25746 Süderholm<br />
          E-Mail: <a href="mailto:info@yoga-heide.de" className="text-[hsl(var(--primary))] hover:underline">info@yoga-heide.de</a><br />
          Telefon: <a href="tel:+4915128085383" className="text-[hsl(var(--primary))] hover:underline">+49 151 28085383</a>
        </address>

        <div className="space-y-10">
          <Section title="1. Geltungsbereich">
            <P>
              Diese Allgemeinen Geschäftsbedingungen (AGB) gelten für sämtliche Leistungen und Angebote von Santosha Yoga
              by Tessa, insbesondere für Yogakurse, Workshops, Specials, Personal Yoga sowie sonstige Veranstaltungen. Mit
              der Buchung einer Leistung erkennt die Kundin bzw. der Kunde diese AGB verbindlich an.
            </P>
          </Section>

          <Section title="2. Anmeldung und Buchung">
            <P>
              Die Anmeldung zu Yogakursen erfolgt über den auf der Website bereitgestellten Stundenplan. Für die Buchung
              ist die Angabe personenbezogener Daten erforderlich (z.&nbsp;B. Name, E-Mail-Adresse,
              Zahlungsinformationen). Buchungen sind verbindlich und gelten erst nach vollständigem Zahlungseingang als
              bestätigt.
            </P>
          </Section>

          <Section title="3. Leistungen und Gültigkeit">
            <P>
              Es werden Gruppenstunden, 5er- und 10er-Karten sowie Personal Yoga nach individueller Vereinbarung
              angeboten. 5er- und 10er-Karten haben eine Gültigkeit von maximal einem Jahr ab Kaufdatum. Karten sind
              übertragbar, jedoch vom Umtausch und von der Rückerstattung ausgeschlossen.
            </P>
          </Section>

          <Section title="4. Zahlungsbedingungen">
            <P>
              Die Zahlung erfolgt über die auf der Website bereitgestellten Zahlungsmittel (z.&nbsp;B. PayPal, Rechnung).
              Der vollständige Betrag ist unmittelbar bei der Buchung fällig.
            </P>
          </Section>

          <Section title="5. Stornierung und Rücktritt">
            <P>
              Eine kostenfreie Stornierung gebuchter Stunden ist bis spätestens 24 Stunden vor Kursbeginn möglich. Bei
              späterer Absage oder Nichterscheinen wird die volle Kursgebühr berechnet bzw. die Einheit von der Karte
              abgezogen.
            </P>
            <P>
              Für Workshops und Specials gilt: Bei Absage bis 5 Tage vor Beginn der Veranstaltung werden 50&nbsp;% des
              Kaufpreises erstattet, bei einer Absage bis 3 Tage vor Beginn ist eine Rückerstattung ausgeschlossen.
            </P>
          </Section>

          <Section title="6. Verspätete Teilnahme">
            <P>
              Bei verspätetem Erscheinen besteht kein Anspruch auf Teilnahme, sofern dadurch der Ablauf des Kurses
              gestört wird. Eine Rückerstattung erfolgt in diesem Fall nicht.
            </P>
          </Section>

          <Section title="7. Haftungsausschluss">
            <P>
              Die Teilnahme an allen Angeboten erfolgt auf eigene Verantwortung. Santosha Yoga by Tessa übernimmt keine
              Haftung für Verletzungen, Unfälle oder gesundheitliche Schäden, die während oder infolge der Teilnahme
              entstehen. Es wird empfohlen, bei gesundheitlichen Einschränkungen vorab ärztlichen Rat einzuholen.
            </P>
          </Section>

          <Section title="8. Gesundheitliche Voraussetzungen">
            <P>
              Die Teilnehmenden sind verpflichtet, eigenverantwortlich zu prüfen, ob sie gesundheitlich in der Lage sind,
              an den angebotenen Kursen teilzunehmen. Bestehende gesundheitliche Einschränkungen sind der Kursleitung vor
              Beginn mitzuteilen.
            </P>
          </Section>

          <Section title="9. Hausordnung und Verhaltensregeln">
            <P>
              Mobiltelefone sind im Kursraum nicht gestattet und vor Beginn des Kurses außerhalb aufzubewahren. Eigene
              Getränke dürfen mitgebracht werden. Die Teilnehmenden werden gebeten, pünktlich zu erscheinen, da ein
              verspäteter Einstieg den Kursablauf stören kann.
            </P>
          </Section>

          <Section title="10. Ausschluss von Teilnehmenden">
            <P>
              Santosha Yoga by Tessa behält sich vor, Teilnehmende bei unangemessenem Verhalten oder bei Verstößen gegen
              die Hausordnung vom Kurs auszuschließen. Eine Rückerstattung erfolgt in diesem Fall nicht.
            </P>
          </Section>

          <Section title="11. Datenschutz">
            <P>
              Zur Durchführung der Buchung und Organisation der Kurse ist die Verarbeitung personenbezogener Daten
              (z.&nbsp;B. Name, E-Mail-Adresse, Zahlungsinformationen) erforderlich. Diese Daten werden ausschließlich
              für interne Zwecke verwendet und nicht an Dritte weitergegeben. Weitere Informationen sind der{" "}
              <a href="/datenschutz" className="text-[hsl(var(--primary))] hover:underline">Datenschutzerklärung</a>{" "}
              auf der Website zu entnehmen.
            </P>
          </Section>

          <Section title="12. Änderungen und Absagen durch den Anbieter">
            <P>
              Santosha Yoga by Tessa behält sich vor, Kurse bei Krankheit, unvorhergesehenen Ereignissen, zu geringer
              Teilnehmerzahl oder anderen wichtigen Gründen abzusagen. In diesem Fall werden bereits gezahlte Gebühren
              vollständig erstattet oder auf Wunsch gutgeschrieben.
            </P>
          </Section>

          <Section title="13. Mindestteilnehmerzahl">
            <P>
              Santosha Yoga by Tessa behält sich vor, Kurse nur bei Erreichen einer Mindestteilnehmerzahl durchzuführen.
            </P>
          </Section>

          <Section title="14. Widerrufsrecht">
            <P>
              Verbraucherinnen und Verbraucher haben grundsätzlich ein gesetzliches Widerrufsrecht bei
              Fernabsatzverträgen. Für Dienstleistungen im Bereich Freizeitbetätigung (z.&nbsp;B. Yogakurse, Workshops
              oder Specials), die zu einem bestimmten Termin oder Zeitraum stattfinden, besteht gemäß §&nbsp;312g
              Abs.&nbsp;2 Nr.&nbsp;9 BGB kein Widerrufsrecht.
            </P>
          </Section>

          <Section title="15. Schlussbestimmungen">
            <P>
              Sollten einzelne Bestimmungen dieser AGB ganz oder teilweise unwirksam sein, bleibt die Wirksamkeit der
              übrigen Bestimmungen unberührt. Es gilt das Recht der Bundesrepublik Deutschland. Sofern gesetzlich
              zulässig, ist der Gerichtsstand der Sitz von Santosha Yoga by Tessa.
            </P>
          </Section>
        </div>
      </div>
    </main>
  );
}
