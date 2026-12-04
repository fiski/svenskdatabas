import { useEffect, useId, useRef, useState } from 'react';
import { COUNTRIES } from '../data/countries';

type Country = (typeof COUNTRIES)[number];

/**
 * How well a country matches the query: 0 exact name or ISO code, 1 name starts
 * with it, 2 name or code contains it, -1 no match. Ranking matters because
 * Enter picks the top match: "kina" must give Kina, not Burkina Faso.
 */
function matchRank(country: Country, query: string): number {
  const q = query.toLowerCase();
  const name = country.name.toLowerCase();
  const iso = country.iso.toLowerCase();
  if (name === q || iso === q) return 0;
  if (name.startsWith(q)) return 1;
  if (name.includes(q) || iso.includes(q)) return 2;
  return -1;
}

function filterCountries(query: string, exclude: (country: Country) => boolean): Country[] {
  return COUNTRIES.map((c) => ({ c, rank: matchRank(c, query) }))
    .filter(({ c, rank }) => rank >= 0 && !exclude(c))
    .sort((a, b) => a.rank - b.rank) // stable: ties keep the list's own order
    .map(({ c }) => c);
}

interface ComboboxOptions {
  /** Countries to hide from the list (already picked, in the multi-select). */
  exclude?: (country: Country) => boolean;
  onPick: (country: Country) => void;
  /** Single-select closes after a pick; multi-select stays open to pick more. */
  closeOnPick: boolean;
}

/**
 * Shared state and keyboard handling for the country pickers, following the
 * WAI-ARIA combobox pattern: focus stays in the input, ↑/↓ move a highlighted
 * option (announced via aria-activedescendant), Enter picks it, Escape closes
 * only the list, Tab closes the list and moves on.
 */
function useCountryCombobox({ exclude = () => false, onPick, closeOnPick }: ComboboxOptions) {
  const [open, setOpen] = useState(false);
  const [query, setQueryState] = useState('');
  const [active, setActive] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const options = filterCountries(query, exclude);

  const setQuery = (value: string) => {
    setQueryState(value);
    setActive(-1);
  };

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const pick = (country: Country) => {
    onPick(country);
    if (closeOnPick) close();
    else setQuery('');
  };

  // Click outside closes the list.
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQueryState('');
        setActive(-1);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Keep the highlighted option visible when arrowing through a long list.
  useEffect(() => {
    if (active >= 0) document.getElementById(`${listboxId}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listboxId]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setOpen(true);
        setActive((i) => Math.min(i + 1, options.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setOpen(true);
        setActive((i) => Math.max(i - 1, 0));
        break;
      case 'Enter':
        // Never let Enter in a picker submit the surrounding form.
        e.preventDefault();
        if (!open) setOpen(true);
        // No highlight yet: Enter after typing "sver" picks the first match.
        else if (options.length > 0) pick(options[active >= 0 ? active : 0]);
        break;
      case 'Escape':
        if (open) {
          // Stop here so the drawer's own Escape handler doesn't close the drawer.
          e.preventDefault();
          e.stopPropagation();
          close();
        }
        break;
      case 'Tab':
        close();
        break;
    }
  };

  const inputProps = {
    role: 'combobox' as const,
    'aria-expanded': open,
    'aria-controls': listboxId,
    'aria-autocomplete': 'list' as const,
    'aria-activedescendant': open && active >= 0 ? optionId(active) : undefined,
    autoComplete: 'off',
  };

  return { open, setOpen, query, setQuery, active, setActive, options, pick, wrapperRef, listboxId, optionId, inputProps, onKeyDown };
}

type Combobox = ReturnType<typeof useCountryCombobox>;

interface CountryListboxProps {
  cb: Combobox;
  label: string;
  isSelected: (country: Country) => boolean;
  emptyText: string;
}

function CountryListbox({ cb, label, isSelected, emptyText }: CountryListboxProps) {
  return (
    <div className="country-select-dropdown" id={cb.listboxId} role="listbox" aria-label={label}>
      {cb.options.length === 0 ? (
        <div className="country-select-option country-select-empty" role="option" aria-disabled="true" aria-selected="false">
          {emptyText}
        </div>
      ) : (
        cb.options.map((c, index) => (
          <div
            key={c.iso}
            id={cb.optionId(index)}
            role="option"
            aria-selected={isSelected(c)}
            className={`country-select-option${isSelected(c) ? ' selected' : ''}${index === cb.active ? ' active' : ''}`}
            // preventDefault keeps focus in the input, so typing can continue after a click.
            onMouseDown={(e) => {
              e.preventDefault();
              cb.pick(c);
            }}
            onMouseEnter={() => cb.setActive(index)}
          >
            {c.name}
          </div>
        ))
      )}
    </div>
  );
}

interface CountrySelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
}

/** Single country, stored as an ISO 3166-1 alpha-2 code. */
export function CountrySelect({ id, label, value, onChange, placeholder = 'Välj land...' }: CountrySelectProps) {
  const selectedName = COUNTRIES.find((c) => c.iso === value)?.name ?? '';
  const cb = useCountryCombobox({ onPick: (c) => onChange(c.iso), closeOnPick: true });

  const openList = () => {
    cb.setOpen(true);
    cb.setQuery('');
  };

  return (
    <div className="country-select-wrapper" ref={cb.wrapperRef}>
      <input
        id={id}
        type="text"
        className="country-select-input"
        value={cb.open ? cb.query : selectedName}
        placeholder={placeholder}
        onChange={(e) => cb.setQuery(e.target.value)}
        onFocus={openList}
        onClick={() => !cb.open && openList()}
        readOnly={!cb.open}
        {...cb.inputProps}
        onKeyDown={(e) => {
          // Closed (after a pick) the input is read-only; typing a letter reopens
          // the list and starts the search with that letter.
          if (!cb.open && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault();
            cb.setOpen(true);
            cb.setQuery(e.key);
            return;
          }
          cb.onKeyDown(e);
        }}
      />
      {cb.open && (
        <CountryListbox cb={cb} label={label} isSelected={(c) => c.iso === value} emptyText="Inga resultat" />
      )}
    </div>
  );
}

interface CountryMultiSelectProps {
  id: string;
  label: string;
  selected: string[];
  onChange: (names: string[]) => void;
}

/** Several countries, stored by Swedish name. Picked countries become removable chips. */
export function CountryMultiSelect({ id, label, selected, onChange }: CountryMultiSelectProps) {
  const cb = useCountryCombobox({
    exclude: (c) => selected.includes(c.name),
    onPick: (c) => onChange([...selected, c.name]),
    closeOnPick: false,
  });

  const remove = (name: string) => onChange(selected.filter((s) => s !== name));

  return (
    <div className="country-select-wrapper" ref={cb.wrapperRef}>
      <div className="suggestion-countries">
        {selected.map((name) => (
          <span key={name} className="suggestion-country-chip">
            {name}
            <button
              type="button"
              className="chip-remove"
              // onClick so Enter/Space work; preventDefault on mousedown keeps
              // focus where it was when removing with the mouse.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => remove(name)}
              aria-label={`Ta bort ${name}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          className="suggestion-country-input country-select-input"
          placeholder="Sök land..."
          value={cb.query}
          onChange={(e) => {
            cb.setQuery(e.target.value);
            cb.setOpen(true);
          }}
          onFocus={() => cb.setOpen(true)}
          onClick={() => cb.setOpen(true)}
          {...cb.inputProps}
          onKeyDown={(e) => {
            // Backspace in an empty input removes the last chip.
            if (e.key === 'Backspace' && cb.query === '' && selected.length > 0) {
              remove(selected[selected.length - 1]);
              return;
            }
            cb.onKeyDown(e);
          }}
        />
      </div>
      {cb.open && (
        <CountryListbox
          cb={cb}
          label={label}
          isSelected={() => false}
          emptyText={cb.query ? 'Inga resultat' : 'Alla länder tillagda'}
        />
      )}
    </div>
  );
}
