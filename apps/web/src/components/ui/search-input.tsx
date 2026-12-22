import type { InputHTMLAttributes } from "react";
import { Search } from "lucide-react";
import { cn } from "../../lib/utils";

/*
 * From Uiverse.io by OnlyCodeChannel - https://uiverse.io/OnlyCodeChannel/ugly-penguin-43
 * MIT License, Copyright (c) OnlyCodeChannel (Amine Saradouni)
 */

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  onSearch?: (value: string) => void;
  buttonLabel?: string;
  compact?: boolean;
}

export function SearchInput({
  className,
  onSearch,
  buttonLabel = "Search",
  compact = false,
  value,
  onChange,
  ...props
}: SearchInputProps) {
  function submitSearch() {
    onSearch?.(typeof value === "string" ? value : "");
  }

  return (
    <div className={cn("tija-search-box", compact && "tija-search-box-compact", className)}>
      <input
        className="tija-search-input"
        type="search"
        value={value}
        onChange={onChange}
        {...props}
      />
      <button
        className="tija-search-button"
        type="button"
        aria-label={buttonLabel}
        onClick={submitSearch}
      >
        <Search size={21} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </div>
  );
}
