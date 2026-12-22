import { useState } from "react";
import { CalendarDays, RotateCcw } from "lucide-react";
import useDateFilter from "../../hooks/use-date-filter";
import { Button } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import DateRangePicker from "./date-range-picker";

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftDays(days: number) {
  const end = new Date();
  end.setDate(end.getDate() + days);
  return isoDate(end);
}

export default function DateFilterCard() {
  const { draftRange, setDraftRange, applyDraft, reset } = useDateFilter();
  const [error, setError] = useState("");

  const presets = [
    ["Today", () => { const d = isoDate(new Date()); return { start: d, end: d }; }],
    ["Yesterday", () => { const d = shiftDays(-1); return { start: d, end: d }; }],
    ["Last 7 days", () => { const end = isoDate(new Date()); const start = new Date(); start.setDate(start.getDate() - 6); return { start: isoDate(start), end }; }],
    ["Last 30 days", () => { const end = isoDate(new Date()); const start = new Date(); start.setDate(start.getDate() - 29); return { start: isoDate(start), end }; }],
    ["This month", () => { const now = new Date(); return { start: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)), end: isoDate(now) }; }],
    ["Last month", () => { const now = new Date(); const start = new Date(now.getFullYear(), now.getMonth() - 1, 1); const end = new Date(now.getFullYear(), now.getMonth(), 0); return { start: isoDate(start), end: isoDate(end) }; }],
  ] as const;

  function applyPreset(range: { start: string; end: string }) {
    setError("");
    setDraftRange(range);
  }

  function apply() {
    if (!draftRange.start || !draftRange.end) {
      setError("Choose both a start and end date.");
      return;
    }
    if (draftRange.start > draftRange.end) {
      setError("Start date cannot be after end date.");
      return;
    }
    if (draftRange.end > isoDate(new Date())) {
      setError("Future dates are not available.");
      return;
    }
    setError("");
    applyDraft();
  }

  return (
    <Card className="date-filter-card">
      <CardHeader className="date-filter-header">
        <div className="date-filter-title"><span><CalendarDays size={18} /></span><div><CardTitle>Business date range</CardTitle><p>Filter dashboard records</p></div></div>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setError(""); reset(); }}><RotateCcw size={14} /> Reset</Button>
      </CardHeader>
      <CardContent className="date-filter-body">
        <div className="date-presets">
          {presets.map(([label, getRange]) => <button type="button" key={label} onClick={() => applyPreset(getRange())}>{label}</button>)}
        </div>
        <DateRangePicker start={draftRange.start} end={draftRange.end} onChange={(range) => { setError(""); setDraftRange(range); }} />
        {error && <p className="date-filter-error" role="alert">{error}</p>}
        <div className="date-filter-actions"><Button type="button" onClick={apply}>Apply range</Button></div>
      </CardContent>
    </Card>
  );
}
