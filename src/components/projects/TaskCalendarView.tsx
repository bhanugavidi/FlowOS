"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Task } from "@/lib/types/database";

interface TaskCalendarViewProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function TaskCalendarView({
  tasks,
  onSelectTask,
}: TaskCalendarViewProps) {
  const now = new Date();
  const [cursor, setCursor] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });

  const monthLabel = new Date(
    Date.UTC(cursor.year, cursor.month, 1)
  ).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const days = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(cursor.year, cursor.month, 1));
    const startWeekday = firstDayOfMonth.getUTCDay();
    const daysInMonth = new Date(
      Date.UTC(cursor.year, cursor.month + 1, 0)
    ).getUTCDate();

    const cells: { iso: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ iso: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(cursor.month + 1).padStart(2, "0");
      const day = String(d).padStart(2, "0");
      cells.push({ iso: `${cursor.year}-${m}-${day}`, dayNum: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, dayNum: null });
    }
    return cells;
  }, [cursor]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      if (!task.due_date) continue;
      const list = map.get(task.due_date) || [];
      list.push(task);
      map.set(task.due_date, list);
    }
    return map;
  }, [tasks]);

  const unscheduledTasks = tasks.filter((t) => !t.due_date);

  function shiftMonth(delta: number) {
    setCursor((prev) => {
      const d = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-[26px] text-[#1a1a18]">{monthLabel}</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d9d4c7] bg-[#fffdf8] text-[#1a1a18] hover:bg-[#ece8dd] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              const today = new Date();
              setCursor({ year: today.getFullYear(), month: today.getMonth() });
            }}
            className="min-h-[40px] rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-4 text-[13px] font-medium text-[#1a1a18] hover:bg-[#ece8dd] cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d9d4c7] bg-[#fffdf8] text-[#1a1a18] hover:bg-[#ece8dd] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px] overflow-hidden rounded-[16px] border border-[#e0dbcf]">
          <div className="grid grid-cols-7 border-b border-[#e0dbcf] bg-[#ece8dd] text-[12px] font-semibold text-[#5e5a52]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="px-3 py-2">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 bg-[#fffdf8]">
            {days.map((cell, idx) => {
              const dayTasks = cell.iso ? tasksByDate.get(cell.iso) || [] : [];
              return (
                <div
                  key={idx}
                  className={`min-h-[100px] border-b border-r border-[#e0dbcf] p-2 ${
                    cell.iso ? "bg-[#fffdf8]" : "bg-[#f4f1ea]/50"
                  }`}
                >
                  {cell.dayNum && (
                    <div className="mb-1.5 text-[12px] font-medium text-[#5e5a52]">
                      {cell.dayNum}
                    </div>
                  )}
                  <div className="space-y-1">
                    {dayTasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTask(t)}
                        className={`block w-full truncate rounded-[8px] px-2 py-1 text-left text-[12px] font-medium transition-opacity hover:opacity-80 cursor-pointer ${
                          t.status === "done"
                            ? "bg-[#ece8dd] text-[#5e5a52] line-through"
                            : t.priority === "urgent" || t.priority === "high"
                              ? "bg-[#2b50ff] text-[#ffffff]"
                              : "bg-[#1a1a18] text-[#f4f1ea]"
                        }`}
                      >
                        {t.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {unscheduledTasks.length > 0 && (
        <div className="rounded-[14px] border border-[#e0dbcf] bg-[#ece8dd]/50 p-4">
          <p className="mb-2 text-[13px] font-medium text-[#5e5a52]">
            Tasks without a due date ({unscheduledTasks.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {unscheduledTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTask(t)}
                className="rounded-full border border-[#d9d4c7] bg-[#fffdf8] px-3 py-1 text-[13px] text-[#1a1a18] hover:border-[#1a1a18] cursor-pointer"
              >
                {t.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
