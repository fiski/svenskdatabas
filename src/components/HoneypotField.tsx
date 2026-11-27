interface HoneypotFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * A field no person sees or reaches: off-screen, aria-hidden, out of the tab order.
 * Spam bots that fill every input fill this one too, and the API then drops the
 * submission (functions/_lib/sanity.ts → isBot).
 */
export default function HoneypotField({ value, onChange }: HoneypotFieldProps) {
  return (
    <div className="honeypot-field" aria-hidden="true">
      <label>
        Lämna tomt
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
