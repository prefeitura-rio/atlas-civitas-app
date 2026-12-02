import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import "./usage-date-field.css";

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function localDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const dateLabel = new Intl.DateTimeFormat("pt-BR", { dateStyle: "full" });
const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });

export function UsageDateRangeField({ from, to, onChange }: {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const id = useId();
  const selected = localDate(from);
  const [draftStart, setDraftStart] = useState(from);
  const [draftEnd, setDraftEnd] = useState(to);
  const [choosingEnd, setChoosingEnd] = useState(false);
  const [keyboardDate, setKeyboardDate] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const today = isoDate(new Date());
  const offset = (month.getDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, index) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + index));
  const focusDate = days.find((day) => isoDate(day) === draftStart && day.getMonth() === month.getMonth())
    || days.find((day) => day.getMonth() === month.getMonth());
  const tabDate = focusDate ? isoDate(focusDate) : "";

  useEffect(() => {
    if (!open) return;
    calendarRef.current?.querySelector<HTMLButtonElement>('button[data-date][tabindex="0"]')?.focus();
    function closeOutside(event: MouseEvent) {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (open && keyboardDate) calendarRef.current?.querySelector<HTMLButtonElement>(`button[data-date="${keyboardDate}"]`)?.focus();
  }, [open, keyboardDate, month]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function choose(date: string) {
    if (!choosingEnd) {
      setDraftStart(date);
      setDraftEnd("");
      setChoosingEnd(true);
      return;
    }
    const start = date < draftStart ? date : draftStart;
    const end = date < draftStart ? draftStart : date;
    onChange(start, end);
    close();
  }

  function moveMonth(delta: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next: Date;
    if (event.key in offsets) next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsets[event.key]);
    else if (event.key === "Home" || event.key === "End") {
      const weekday = (date.getDay() + 6) % 7;
      next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + (event.key === "Home" ? -weekday : 6 - weekday));
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      const targetMonth = date.getMonth() + (event.key === "PageUp" ? -1 : 1);
      next = new Date(date.getFullYear(), targetMonth, Math.min(date.getDate(), new Date(date.getFullYear(), targetMonth + 1, 0).getDate()));
    } else return;
    event.preventDefault();
    const nextValue = isoDate(next);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    setKeyboardDate(nextValue);
  }

  return (
    <div className="usageDateField" ref={wrapperRef}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); triggerRef.current?.focus(); } }}>
      <button type="button" ref={triggerRef} className="usageDateTrigger" aria-label={`Período: ${localDate(from).toLocaleDateString("pt-BR")} a ${localDate(to).toLocaleDateString("pt-BR")}`}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? `${id}-calendar` : undefined}
        onClick={() => { if (!open) { setMonth(new Date(selected.getFullYear(), selected.getMonth(), 1)); setDraftStart(from); setDraftEnd(to); setChoosingEnd(false); setKeyboardDate(null); } setOpen((current) => !current); }}>
        <CalendarDays size={17} aria-hidden="true" />
        <span id={`${id}-value`}>{localDate(from).toLocaleDateString("pt-BR")} <span className="usageDateRangeSeparator" aria-hidden="true">—</span> {localDate(to).toLocaleDateString("pt-BR")}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="usageCalendar usageCalendar-right" ref={calendarRef} id={`${id}-calendar`} role="dialog" aria-label="Selecionar período">
          <div className="usageCalendarRangeSummary">
            <div><small>De</small><strong>{localDate(draftStart).toLocaleDateString("pt-BR")}</strong></div>
            <span aria-hidden="true">—</span>
            <div><small>Até</small><strong>{draftEnd ? localDate(draftEnd).toLocaleDateString("pt-BR") : "Selecionar"}</strong></div>
          </div>
          <p className="usageCalendarInstruction" aria-live="polite">{choosingEnd ? "Selecione a data final" : "Selecione a data inicial"}</p>
          <div className="usageCalendarHeader">
            <button type="button" aria-label="Mês anterior" onClick={() => moveMonth(-1)}><ChevronLeft size={17} /></button>
            <span aria-live="polite">{monthLabel.format(month)}</span>
            <button type="button" aria-label="Próximo mês" onClick={() => moveMonth(1)}><ChevronRight size={17} /></button>
          </div>
          <div role="grid" aria-label={monthLabel.format(month)} className="usageCalendarGrid">
            <div role="row" className="usageCalendarWeek">
              {weekdays.map((day) => <span key={day} role="columnheader">{day}</span>)}
            </div>
            {Array.from({ length: 6 }, (_, row) => (
              <div key={row} role="row" className="usageCalendarWeek">
                {days.slice(row * 7, row * 7 + 7).map((day) => {
                  const date = isoDate(day);
                  return (
                    <div key={date} role="gridcell" aria-selected={date === draftStart || date === draftEnd}>
                      <button type="button" data-date={date} tabIndex={date === tabDate ? 0 : -1}
                        className={`usageCalendarDay ${day.getMonth() !== month.getMonth() ? "usageCalendarDayOutside" : ""} ${date === draftStart || date === draftEnd ? "usageCalendarDaySelected" : ""} ${draftEnd && date > draftStart && date < draftEnd ? "usageCalendarDayInRange" : ""}`}
                        aria-label={dateLabel.format(day)} aria-current={date === today ? "date" : undefined}
                        onClick={() => choose(date)} onKeyDown={(event) => navigate(event, day)}>{day.getDate()}</button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="usageCalendarFooter"><span>Selecione início e fim do período</span><button type="button" onClick={close}>Cancelar</button></div>
        </div>
      )}
    </div>
  );
}
