import { createContext, useMemo, useState, type ReactNode } from "react";

export type DateRange = { start: string; end: string };
type DateFilterContextValue = {
  range: DateRange;
  draftRange: DateRange;
  setDraftRange: (range: DateRange) => void;
  applyDraft: () => void;
  reset: () => void;
};

export const DateFilterContext = createContext<DateFilterContextValue | null>(null);

function isoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function defaultLast30Days(): DateRange {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  return { start: isoDate(start), end: isoDate(end) };
}

export default function DateFilterProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(defaultLast30Days, []);
  const [range, setRange] = useState<DateRange>(initial);
  const [draftRange, setDraftRange] = useState<DateRange>(initial);
  const value = useMemo(() => ({
    range,
    draftRange,
    setDraftRange,
    applyDraft: () => setRange(draftRange),
    reset: () => {
      setRange(initial);
      setDraftRange(initial);
    },
  }), [range, draftRange, initial]);
  return <DateFilterContext.Provider value={value}>{children}</DateFilterContext.Provider>;
}
