import { useState, useEffect, useRef } from 'react';
import { postApi } from '../lib/api';
import { CountrySelect, CountryMultiSelect } from './CountryCombobox';
import HoneypotField from './HoneypotField';

interface AddBrandFormProps {
  onCancel: () => void;
  onSubmit: () => void;
}

interface FormValues {
  varumarke: string;
  kategori: string;
  tillverkadISverige: 'Ja' | 'Nej' | 'Delvis' | '';
  borsnoterat: 'Ja' | 'Nej' | '';
  brandLand: string;
  tillverkningslander: string[];
  moderbolag: string;
  moderbolagLand: string;
  agare: string;
  agareLand: string;
  intro: string;
  hallbarhetsFokus: string;
  kommentarer: string;
  kallor: string[];
}

export default function AddBrandForm({ onCancel, onSubmit }: AddBrandFormProps) {
  const [formValues, setFormValues] = useState<FormValues>({
    varumarke: '',
    kategori: '',
    tillverkadISverige: '',
    borsnoterat: '',
    brandLand: 'SE',
    tillverkningslander: [],
    moderbolag: '',
    moderbolagLand: '',
    agare: '',
    agareLand: '',
    intro: '',
    hallbarhetsFokus: '',
    kommentarer: '',
    kallor: [],
  });
  const [email, setEmail] = useState('');
  const [kallaInput, setKallaInput] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ varumarke?: string; kategori?: string; tillverkadISverige?: string }>({});

  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusableSelector =
      'a[href], button:not([disabled]), textarea, input:not([tabindex="-1"]), select, [tabindex]:not([tabindex="-1"])';
    const getFocusable = () =>
      drawerRef.current
        ? Array.from(drawerRef.current.querySelectorAll<HTMLElement>(focusableSelector))
        : [];

    getFocusable()[0]?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }
      if (e.key === 'Tab') {
        const focusable = getFocusable();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onCancel]);

  const handleAddKalla = () => {
    const trimmed = kallaInput.trim();
    if (trimmed && !formValues.kallor.includes(trimmed)) {
      setFormValues((prev) => ({ ...prev, kallor: [...prev.kallor, trimmed] }));
    }
    setKallaInput('');
  };

  const handleRemoveKalla = (kalla: string) => {
    setFormValues((prev) => ({ ...prev, kallor: prev.kallor.filter((k) => k !== kalla) }));
  };

  const handleKallaKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddKalla();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailError('');

    const newFieldErrors: typeof fieldErrors = {};
    if (!formValues.varumarke.trim()) newFieldErrors.varumarke = 'Ange varumärkets namn.';
    if (!formValues.kategori.trim()) newFieldErrors.kategori = 'Ange en kategori.';
    if (!formValues.tillverkadISverige) newFieldErrors.tillverkadISverige = 'Välj ett alternativ.';
    setFieldErrors(newFieldErrors);

    let hasError = Object.keys(newFieldErrors).length > 0;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Ange en giltig e-postadress.');
      hasError = true;
    }
    if (hasError) return;

    setSubmitting(true);

    try {
      await postApi('/api/proposal', { ...formValues, email, website });
      setSubmitted(true);
      setTimeout(() => onSubmit(), 4000);
    } catch (err) {
      console.error('Brand proposal submit failed:', err);
      setError('Något gick fel. Försök igen eller kontakta oss via e-post.');
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="add-brand-backdrop" onClick={onCancel} />
      <div className="add-brand-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="add-brand-drawer-title">
        <div className="add-brand-drawer-header">
          <h2 className="add-brand-drawer-title" id="add-brand-drawer-title">Lägg till märke</h2>
          <button className="add-brand-drawer-close" onClick={onCancel} aria-label="Stäng">✕</button>
        </div>

        {submitted ? (
          <div className="add-brand-drawer-success">
            <div className="suggestion-success">
              Tack! Ditt förslag har skickats och kommer granskas inom kort.
            </div>
          </div>
        ) : (
          <form className="suggestion-form" onSubmit={handleSubmit} noValidate>
            <div className="suggestion-form-grid">
              <div className="suggestion-field">
                <label htmlFor="add-varumarke">Varumärke <span className="suggestion-required">*</span></label>
                <input
                  id="add-varumarke"
                  type="text"
                  value={formValues.varumarke}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, varumarke: e.target.value }))}
                />
                <p className="suggestion-helper-text">Vad heter varumärket?</p>
                {fieldErrors.varumarke && <p className="suggestion-field-error">{fieldErrors.varumarke}</p>}
              </div>

              <div className="suggestion-field">
                <label htmlFor="add-kategori">Kategori <span className="suggestion-required">*</span></label>
                <input
                  id="add-kategori"
                  type="text"
                  value={formValues.kategori}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, kategori: e.target.value }))}
                />
                <p className="suggestion-helper-text">T.ex. Kläder, Skor, Möbler, Elektronik</p>
                {fieldErrors.kategori && <p className="suggestion-field-error">{fieldErrors.kategori}</p>}
              </div>

              <div className="suggestion-field">
                <label>Tillverkad i Sverige <span className="suggestion-required">*</span></label>
                <div className="suggestion-radio-group">
                  {(['Ja', 'Delvis', 'Nej'] as const).map((option) => (
                    <label key={option} className="suggestion-radio-label">
                      <input
                        type="radio"
                        name="add-tillverkadISverige"
                        value={option}
                        checked={formValues.tillverkadISverige === option}
                        onChange={() => setFormValues((prev) => ({ ...prev, tillverkadISverige: option }))}
                      />
                      {option}
                    </label>
                  ))}
                </div>
                <p className="suggestion-helper-text">Tillverkas produkterna (åtminstone delvis) i Sverige?</p>
                {fieldErrors.tillverkadISverige && <p className="suggestion-field-error">{fieldErrors.tillverkadISverige}</p>}
              </div>

              <div className="suggestion-field">
                <label>Börsnoterat</label>
                <div className="suggestion-radio-group">
                  {(['Ja', 'Nej'] as const).map((option) => (
                    <label key={option} className="suggestion-radio-label">
                      <input
                        type="radio"
                        name="add-borsnoterat"
                        value={option}
                        checked={formValues.borsnoterat === option}
                        onChange={() => setFormValues((prev) => ({ ...prev, borsnoterat: option }))}
                      />
                      {option}
                    </label>
                  ))}
                </div>
                <p className="suggestion-helper-text">Är företaget eller dess ägare börsnoterat?</p>
              </div>

              <div className="suggestion-field suggestion-field-full">
                <label htmlFor="add-tillverkningslander">Tillverkningsländer</label>
                <CountryMultiSelect
                  id="add-tillverkningslander"
                  label="Tillverkningsländer"
                  selected={formValues.tillverkningslander}
                  onChange={(names) => setFormValues((prev) => ({ ...prev, tillverkningslander: names }))}
                />
                <p className="suggestion-helper-text">Välj alla länder där produkterna tillverkas</p>
              </div>

              <div className="suggestion-field">
                <label htmlFor="add-moderbolag">Moderbolag</label>
                <input
                  id="add-moderbolag"
                  type="text"
                  value={formValues.moderbolag}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, moderbolag: e.target.value }))}
                />
                <p className="suggestion-helper-text">Det direkta moderbolaget (lämna tomt om okänt)</p>
              </div>

              <div className="suggestion-field">
                <label htmlFor="add-moderbolagLand">Moderbolagets land</label>
                <CountrySelect
                  id="add-moderbolagLand"
                  label="Moderbolagets land"
                  value={formValues.moderbolagLand}
                  onChange={(iso) => setFormValues((prev) => ({ ...prev, moderbolagLand: iso }))}
                  placeholder="Välj land..."
                />
                <p className="suggestion-helper-text">Moderbolagets registreringsland</p>
              </div>

              <div className="suggestion-field">
                <label htmlFor="add-agare">Ägare</label>
                <input
                  id="add-agare"
                  type="text"
                  value={formValues.agare}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, agare: e.target.value }))}
                />
                <p className="suggestion-helper-text">Den yttersta ägaren i ägarkedjan (lämna tomt om okänt)</p>
              </div>

              <div className="suggestion-field">
                <label htmlFor="add-agareLand">Ägarens land</label>
                <CountrySelect
                  id="add-agareLand"
                  label="Ägarens land"
                  value={formValues.agareLand}
                  onChange={(iso) => setFormValues((prev) => ({ ...prev, agareLand: iso }))}
                  placeholder="Välj land..."
                />
                <p className="suggestion-helper-text">Ägarens registreringsland</p>
              </div>

              <div className="suggestion-field suggestion-field-full">
                <label htmlFor="add-intro">Om varumärket</label>
                <textarea
                  id="add-intro"
                  value={formValues.intro}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, intro: e.target.value }))}
                />
                <p className="suggestion-helper-text">Kort beskrivning, t.ex. år grundat, produkttyp, historia</p>
              </div>

              <div className="suggestion-field">
                <label htmlFor="add-hallbarhet">Hållbarhetsfokus</label>
                <input
                  id="add-hallbarhet"
                  type="text"
                  value={formValues.hallbarhetsFokus}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, hallbarhetsFokus: e.target.value }))}
                />
                <p className="suggestion-helper-text">T.ex. certifieringar, återbruk, klimatmål (valfritt)</p>
              </div>

              <div className="suggestion-field suggestion-field-full">
                <label>Källor (länkar)</label>
                <div className="suggestion-countries">
                  {formValues.kallor.map((kalla) => (
                    <span key={kalla} className="suggestion-country-chip">
                      {kalla}
                      <button
                        type="button"
                        className="chip-remove"
                        onClick={() => handleRemoveKalla(kalla)}
                        aria-label={`Ta bort ${kalla}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="url"
                    className="suggestion-country-input"
                    placeholder="Lägg till länk..."
                    value={kallaInput}
                    onChange={(e) => setKallaInput(e.target.value)}
                    onKeyDown={handleKallaKeyDown}
                    onBlur={handleAddKalla}
                  />
                </div>
                <p className="suggestion-helper-text">Länkar som styrker uppgifterna (t.ex. årsredovisning, allabolag.se)</p>
              </div>

              <div className="suggestion-field">
                <label htmlFor="add-email">
                  Din e-postadress <span className="suggestion-required">*</span>
                </label>
                <input
                  id="add-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <p className="suggestion-helper-text">Obligatorisk uppgift</p>
                {emailError && <p className="suggestion-field-error">{emailError}</p>}
              </div>

              <div className="suggestion-field suggestion-field-full">
                <label htmlFor="add-kommentarer">Eventuella kommentarer</label>
                <textarea
                  id="add-kommentarer"
                  value={formValues.kommentarer}
                  onChange={(e) => setFormValues((prev) => ({ ...prev, kommentarer: e.target.value }))}
                  placeholder="Ange gärna källor, länkar eller annan information som stödjer ditt förslag..."
                />
              </div>
            </div>

            <HoneypotField value={website} onChange={setWebsite} />

            {error && <div className="suggestion-error">{error}</div>}

            <div className="suggestion-form-actions">
              <button type="submit" className="suggestion-submit-btn" disabled={submitting}>
                {submitting ? 'Skickar...' : 'Skicka förslag'}
              </button>
              <button type="button" className="suggestion-cancel-btn" onClick={onCancel}>
                Avbryt
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
