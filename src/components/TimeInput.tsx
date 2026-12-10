import React, { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { parseFlexibleTimeInput, stepTimeString } from '../utils/timeCalculations';

interface TimeInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  className?: string;
  wrapperClassName?: string;
  compact?: boolean;
  title?: string;
  ariaLabel?: string;
  id?: string;
}

export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  onChange,
  disabled = false,
  className = '',
  wrapperClassName = '',
  compact = false,
  title,
  ariaLabel,
  id,
}) => {
  const [draft, setDraft] = useState<string>(value);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [isInvalidDraft, setIsInvalidDraft] = useState<boolean>(false);

  const justFocusedRef = useRef<boolean>(false);
  const skipBlurCommitRef = useRef<boolean>(false);
  const pickerRef = useRef<HTMLInputElement | null>(null);

  // Sync external updates (e.g. cascading auto end-times, week switches, or resets) ONLY when not actively editing
  useEffect(() => {
    if (!isFocused) {
      setDraft(value);
      setIsInvalidDraft(false);
    }
  }, [value, isFocused]);

  const commitDraft = (raw: string): string | null => {
    const parsed = parseFlexibleTimeInput(raw, false);
    if (parsed) {
      setDraft(parsed);
      setIsInvalidDraft(false);
      if (parsed !== value) {
        onChange(parsed);
      }
      return parsed;
    }
    setDraft(value);
    setIsInvalidDraft(false);
    return null;
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    setDraft(value);
    setIsInvalidDraft(false);
    justFocusedRef.current = true;
    skipBlurCommitRef.current = false;
    const input = e.currentTarget;
    window.requestAnimationFrame(() => {
      if (document.activeElement === input) {
        input.select();
      }
    });
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLInputElement>) => {
    if (justFocusedRef.current) {
      e.preventDefault();
      justFocusedRef.current = false;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);

    const completeParsed = parseFlexibleTimeInput(raw, true);
    if (completeParsed) {
      setIsInvalidDraft(false);
      if (completeParsed !== value) {
        onChange(completeParsed);
      }
      return;
    }

    const trimmed = raw.trim();
    const hasBadChars = trimmed.length > 0 && /[^\d:.,\-\s]/.test(trimmed);
    const looksCompleteButInvalid =
      (trimmed.length >= 4 && !parseFlexibleTimeInput(trimmed, false)) ||
      (trimmed.includes(':') &&
        trimmed.split(':')[1]?.length >= 2 &&
        !parseFlexibleTimeInput(trimmed, false));

    setIsInvalidDraft(hasBadChars || looksCompleteButInvalid);
  };

  const handleBlur = () => {
    setIsFocused(false);
    justFocusedRef.current = false;
    if (skipBlurCommitRef.current) {
      skipBlurCommitRef.current = false;
      setDraft(value);
      setIsInvalidDraft(false);
      return;
    }
    commitDraft(draft);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitDraft(draft);
      skipBlurCommitRef.current = true;
      e.currentTarget.blur();
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      skipBlurCommitRef.current = true;
      setDraft(value);
      setIsInvalidDraft(false);
      e.currentTarget.blur();
      return;
    }

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const base = parseFlexibleTimeInput(draft, false) || value || '07:00';
      const step = (e.shiftKey ? 15 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
      const next = stepTimeString(base, step);
      setDraft(next);
      setIsInvalidDraft(false);
      if (next !== value) {
        onChange(next);
      }
    }
  };

  const handleOpenPicker = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (disabled || !pickerRef.current) return;
    const picker = pickerRef.current as HTMLInputElement & { showPicker?: () => void };
    if (typeof picker.showPicker === 'function') {
      try {
        picker.showPicker();
        return;
      } catch {
        // Fallback below
      }
    }
    picker.focus();
    picker.click();
  };

  const handlePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.value;
    if (!picked) return;
    setDraft(picked);
    setIsInvalidDraft(false);
    if (picked !== value) {
      onChange(picked);
    }
  };

  return (
    <div className={`relative flex items-center ${wrapperClassName}`}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        maxLength={8}
        placeholder="00:00"
        value={draft}
        disabled={disabled}
        title={title || 'Uhrzeit direkt tippen (z. B. 07:48 oder 0748) · Pfeiltasten ±1 Min. (Shift ±15 Min.)'}
        aria-label={ariaLabel}
        onFocus={handleFocus}
        onMouseUp={handleMouseUp}
        onChange={handleInputChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={`${className} tabular-nums ${compact ? 'pr-7' : 'pr-9'} ${
          isInvalidDraft ? '!border-rose-500/80 !shadow-[0_0_12px_rgba(244,63,94,0.35)]' : ''
        }`}
      />

      <input
        ref={pickerRef}
        type="time"
        value={value}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onChange={handlePickerChange}
        className="sr-only pointer-events-none"
      />

      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onClick={handleOpenPicker}
        title="Uhrzeit über Auswahlfeld wählen"
        aria-label="Uhrzeit auswählen"
        className={`absolute right-1 flex items-center justify-center rounded text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
          compact ? 'w-6 h-6' : 'w-7 h-7 right-1.5'
        }`}
      >
        <Clock className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      </button>
    </div>
  );
};
