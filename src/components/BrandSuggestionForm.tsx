import { useState } from 'react';
import { Brand } from '../types/brand';
import { postApi } from '../lib/api';
import KoncernstrukturTree from './KoncernstrukturTree';
import HoneypotField from './HoneypotField';

interface BrandSuggestionFormProps {
  brand: Brand;
  onCancel: () => void;
  onSubmit: () => void;
}

interface FormValues {
  varumarke: string;
  kategori: string;
  tillverkadISverige: 'Ja' | 'Nej' | 'Delvis';
  tillverkningslander: string[];
  intro: string;
  hallbarhetsFokus: string;
  koncernNote: string;
  kommentarer: string;
  kallor: string[];
}

export default function BrandSuggestionForm({ brand, onCancel, onSubmit }: BrandSuggestionFormProps) {
  const [formValues, setFormValues] = useState<FormValues>({
    varumarke: brand.varumärke,
    kategori: brand.kategori,
    tillverkadISverige: brand.tillverkadISverige,
    tillverkningslander: [...(brand.merInfo.tillverkningsländer ?? [])],
    intro: brand.merInfo.intro ?? '',
    hallbarhetsFokus: brand.merInfo.hallbarhetsFokus ?? '',
    koncernNote: '',
    kommentarer: '',
    kallor: [],
  });
  const [email, setEmail] = useState('');
  const [countryInput, setCountryInput] = useState('');
  const [kallaInput, setKallaInput] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');

  const handleAddCountry = () => {
    const trimmed = countryInput.trim();
    if (trimmed && !formValues.tillverkningslander.includes(trimmed)) {
      setFormValues((prev) => ({
        ...prev,
        tillverkningslander: [...prev.tillverkningslander, trimmed],
      }));
    }
    setCountryInput('');
  };

  const handleRemoveCountry = (country: string) => {
    setFormValues((prev) => ({
      ...prev,
      tillverkningslander: prev.tillverkningslander.filter((c) => c !== country),
    }));
  };

  const handleCountryKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCountry();
    }
  };

  const handleAddKalla = () => {
    const trimmed = kallaInput.trim();
    if (trimmed && !formValues.kallor.includes(trimmed)) {
      setFormValues((prev) => ({ ...prev, kallor: [...prev.kallor, trimmed] }));
    }
    setKallaInput('');
  };

  const handleRemoveKalla = (kalla: string) => {
    setFormValues((prev) => ({
      ...prev,
      kallor: prev.kallor.filter((k) => k !== kalla),
    }));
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

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Ange en giltig e-postadress.');
      return;
    }

    setSubmitting(true);

    const originalValues = {
      varumarke: brand.varumärke,
      kategori: brand.kategori,
      tillverkadISverige: brand.tillverkadISverige,
      tillverkningslander: brand.merInfo.tillverkningsländer ?? [],
      intro: brand.merInfo.intro ?? '',
      hallbarhetsFokus: brand.merInfo.hallbarhetsFokus ?? '',
    };

    const suggestedChanges: Record<string, unknown> = {};
    if (formValues.varumarke !== brand.varumärke) suggestedChanges.varumarke = formValues.varumarke;
    if (formValues.kategori !== brand.kategori) suggestedChanges.kategori = formValues.kategori;
    if (formValues.tillverkadISverige !== brand.tillverkadISverige) suggestedChanges.tillverkadISverige = formValues.tillverkadISverige;
    const origLands = JSON.stringify(brand.merInfo.tillverkningsländer ?? []);
    const newLands = JSON.stringify(formValues.tillverkningslander);
    if (origLands !== newLands) suggestedChanges.tillverkningslander = formValues.tillverkningslander;
    if (formValues.intro !== (brand.merInfo.intro ?? '')) suggestedChanges.intro = formValues.intro;
    if (formValues.hallbarhetsFokus !== (brand.merInfo.hallbarhetsFokus ?? '')) suggestedChanges.hallbarhetsFokus = formValues.hallbarhetsFokus;
    if (formValues.koncernNote.trim()) suggestedChanges.koncernNote = formValues.koncernNote;
    if (formValues.kommentarer.trim()) suggestedChanges.kommentarer = formValues.kommentarer;
    if (formValues.kallor.length > 0) suggestedChanges.kallor = formValues.kallor;

    try {
      await postApi('/api/suggestion', {
        brandId: brand.id,
        brandName: brand.varumärke,
        email,
        suggestedChanges,
        originalValues,
        website,
      });
      setSubmitted(true);
      setTimeout(() => onSubmit(), 2000);
    } catch (err) {
      console.error('Suggestion submit failed:', err);
      setError('Något gick fel. Försök igen eller kontakta oss via e-post.');
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="suggestion-form">
        <div className="suggestion-success">
          Tack! Ditt förslag har skickats och kommer granskas inom kort.
        </div>
      </div>
    );
  }

  return (
    <div className="suggestion-form">
      <div className="suggestion-form-title">Föreslå ändring för {brand.varumärke}</div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="suggestion-form-grid">
          <div className="suggestion-field">
            <label htmlFor={`varumarke-${brand.id}`}>Varumärke</label>
            <input
              id={`varumarke-${brand.id}`}
              type="text"
              value={formValues.varumarke}
              onChange={(e) => setFormValues((prev) => ({ ...prev, varumarke: e.target.value }))}
            />
          </div>

          <div className="suggestion-field">
            <label htmlFor={`kategori-${brand.id}`}>Kategori</label>
            <input
              id={`kategori-${brand.id}`}
              type="text"
              value={formValues.kategori}
              onChange={(e) => setFormValues((prev) => ({ ...prev, kategori: e.target.value }))}
            />
          </div>

          <div className="suggestion-field">
            <label>Tillverkad i Sverige</label>
            <div className="suggestion-radio-group">
              {(['Ja', 'Delvis', 'Nej'] as const).map((option) => (
                <label key={option} className="suggestion-radio-label">
                  <input
                    type="radio"
                    name={`tillverkadISverige-${brand.id}`}
                    value={option}
                    checked={formValues.tillverkadISverige === option}
                    onChange={() =>
                      setFormValues((prev) => ({ ...prev, tillverkadISverige: option }))
                    }
                  />
                  {option}
                </label>
              ))}
            </div>
          </div>

          <div className="suggestion-field">
            <label>Tillverkningsländer</label>
            <div className="suggestion-countries">
              {formValues.tillverkningslander.map((country) => (
                <span key={country} className="suggestion-country-chip">
                  {country}
                  <button
                    type="button"
                    className="chip-remove"
                    onClick={() => handleRemoveCountry(country)}
                    aria-label={`Ta bort ${country}`}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                className="suggestion-country-input"
                placeholder="Lägg till land..."
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
                onKeyDown={handleCountryKeyDown}
                onBlur={handleAddCountry}
              />
            </div>
          </div>

          <div className="suggestion-field">
            <label htmlFor={`intro-${brand.id}`}>Om varumärket</label>
            <textarea
              id={`intro-${brand.id}`}
              value={formValues.intro}
              onChange={(e) => setFormValues((prev) => ({ ...prev, intro: e.target.value }))}
            />
          </div>

          <div className="suggestion-field">
            <label htmlFor={`hallbarhet-${brand.id}`}>Hållbarhetsfokus</label>
            <input
              id={`hallbarhet-${brand.id}`}
              type="text"
              value={formValues.hallbarhetsFokus}
              onChange={(e) =>
                setFormValues((prev) => ({ ...prev, hallbarhetsFokus: e.target.value }))
              }
            />
          </div>

          <div className="suggestion-field">
            <label>Nuvarande koncernstruktur</label>
            <div className="suggestion-tree-display">
              <KoncernstrukturTree
                koncernstruktur={brand.merInfo.koncernstruktur}
                currentBrandName={brand.varumärke}
                currentBrandStatus={brand.tillverkadISverige}
              />
            </div>
          </div>

          <div className="suggestion-field">
            <label htmlFor={`koncern-${brand.id}`}>Notering om koncernstruktur</label>
            <textarea
              id={`koncern-${brand.id}`}
              value={formValues.koncernNote}
              onChange={(e) =>
                setFormValues((prev) => ({ ...prev, koncernNote: e.target.value }))
              }
              placeholder="Beskriv önskade ändringar i ägarstruktur..."
            />
          </div>

          <div className="suggestion-field">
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
            <p className="suggestion-helper-text">Länkar som styrker ditt förslag (t.ex. årsredovisning, allabolag.se)</p>
          </div>

          <div className="suggestion-field">
            <label htmlFor={`email-${brand.id}`}>
              Din e-postadress <span className="suggestion-required">*</span>
            </label>
            <input
              id={`email-${brand.id}`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <p className="suggestion-helper-text">Obligatorisk uppgift</p>
            {emailError && <p className="suggestion-field-error">{emailError}</p>}
          </div>

          <div className="suggestion-field suggestion-field-full">
            <label htmlFor={`kommentarer-${brand.id}`}>Eventuella kommentarer</label>
            <textarea
              id={`kommentarer-${brand.id}`}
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
    </div>
  );
}
