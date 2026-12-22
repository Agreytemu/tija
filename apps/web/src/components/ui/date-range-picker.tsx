import { Input } from "./input";
import { Label } from "./label";

export default function DateRangePicker({
  start,
  end,
  onChange,
}: {
  start: string;
  end: string;
  onChange: (range: { start: string; end: string }) => void;
}) {
  const today = new Intl.DateTimeFormat("en-CA").format(new Date());
  return (
    <div className="date-range-picker">
      <div className="form-field">
        <Label htmlFor="filter-start">Start date</Label>
        <Input id="filter-start" type="date" max={today} value={start} onChange={(event) => onChange({ start: event.target.value, end })} />
      </div>
      <span className="date-range-separator">to</span>
      <div className="form-field">
        <Label htmlFor="filter-end">End date</Label>
        <Input id="filter-end" type="date" min={start || undefined} max={today} value={end} onChange={(event) => onChange({ start, end: event.target.value })} />
      </div>
    </div>
  );
}
