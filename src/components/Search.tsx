import { useRef } from 'react';

interface SearchProps {
  currentInput: string;
  onInputChange: (value: string) => void;
  searchTags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onClearAll: () => void;
  onTagAdded?: (tag: string) => void;
}

export default function Search({
  currentInput,
  onInputChange,
  searchTags,
  onAddTag,
  onRemoveTag,
  onClearAll,
  onTagAdded
}: SearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Detect if device is mobile (iOS or Android)
  const isMobileDevice = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
  };

  const handleClear = () => {
    if (currentInput.trim()) {
      onInputChange('');
    } else {
      onClearAll();
    }
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (currentInput.trim()) {
        onAddTag(currentInput);
        onTagAdded?.(currentInput.trim());
      }
    } else if (e.key === 'Escape') {
      handleClear();
    }
  };

  const handleSearchClick = () => {
    // Only scroll on mobile devices - desktop doesn't need this behavior
    if (isMobileDevice() && inputRef.current) {
      const searchWrapper = inputRef.current.closest('.search-wrapper');

      if (searchWrapper) {
        // Mobile: Instant scroll to top - reliable and avoids janky animation with keyboard
        setTimeout(() => {
          searchWrapper.scrollIntoView({
            behavior: 'auto', // Instant scroll
            block: 'start'
          });
        }, 100);
      }
    }
    // Desktop: No scroll behavior (do nothing)
  };

  return (
    <>
      <div className="search">
        <div className="search-icon">
          <svg viewBox="0 0 48 48" fill="none">
            <path
              d="M34 32L40 38M22 34C15.3726 34 10 28.6274 10 22C10 15.3726 15.3726 10 22 10C28.6274 10 34 15.3726 34 22C34 28.6274 28.6274 34 22 34Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <input
          ref={inputRef}
          type="text"
          placeholder="Sök i registret"
          className="search-input"
          value={currentInput}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onClick={handleSearchClick}
        />
      </div>
      {searchTags.length === 0 && (
        <p className="search-helper-text">
          Du kan söka och filtrera efter flera saker samtidigt, skriv t.ex "kläder" + enter och "ja" + enter för att enbart visa kategorin kläder som är tillverkade i Sverige.
        </p>
      )}
      {searchTags.length > 0 && (
        <div className="search-chips-container">
          {searchTags.map((tag) => (
            <div key={tag} className="search-chip">
              <span className="search-chip-text">{tag}</span>
              <button
                className="search-chip-close"
                onClick={() => onRemoveTag(tag)}
                aria-label={`Ta bort sökning: ${tag}`}
                type="button"
              >
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                  <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
