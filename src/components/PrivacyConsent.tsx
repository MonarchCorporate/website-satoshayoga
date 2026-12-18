import { Link } from "react-router-dom";

interface PrivacyConsentProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
  className?: string;
  /** Also require acceptance of the AGB (for bookings and purchases). */
  withTerms?: boolean;
}

const linkCls = "text-[hsl(var(--primary))] hover:underline";

export function PrivacyConsent({ checked, onChange, id = "privacy-consent", className = "", withTerms = false }: PrivacyConsentProps) {
  return (
    <label
      htmlFor={id}
      className={`flex items-start gap-2 text-xs text-[hsl(var(--muted-foreground))] cursor-pointer ${className}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 accent-[hsl(var(--primary))]"
        required
      />
      <span>
        Ich habe die{" "}
        {withTerms && (
          <>
            <Link to="/agb" target="_blank" rel="noopener noreferrer" className={linkCls}>
              AGB
            </Link>{" "}
            und die{" "}
          </>
        )}
        <Link
          to="/datenschutz"
          target="_blank"
          rel="noopener noreferrer"
          className={linkCls}
        >
          Datenschutzerklärung
        </Link>{" "}
        gelesen und stimme {withTerms ? "ihnen" : "ihr"} zu.
      </span>
    </label>
  );
}
