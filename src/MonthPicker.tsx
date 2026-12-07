import { CalendarDays } from "lucide-react";

export default function MonthPicker({ year, month, disabled = false, onChange }: {
  year: number;
  month: number;
  disabled?: boolean;
  onChange: (year: number, month: number) => void;
}) {
  return <label className="corner-month-picker">
    <CalendarDays size={16} aria-hidden="true" />
    <input type="month" aria-label="Ledger month" min="2000-01" max="2100-12"
      value={`${year}-${String(month).padStart(2, "0")}`} disabled={disabled}
      onInput={event => {
        const value = event.currentTarget.value;
        if (!/^\d{4}-\d{2}$/.test(value)) return;
        const [nextYear, nextMonth] = value.split("-").map(Number);
        if (nextYear >= 2000 && nextYear <= 2100 && nextMonth >= 1 && nextMonth <= 12)
          onChange(nextYear, nextMonth);
      }} />
  </label>;
}
