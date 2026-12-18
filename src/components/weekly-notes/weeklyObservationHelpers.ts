import type { ChildWeeklyObservation } from "@/types";

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(dateStr: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function getCurrentNurseryWeek(): { start: string; end: string } {
  const today = new Date();
  const dayOfWeek = today.getDay(); // Sunday = 0 ... Saturday = 6
  const startDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - dayOfWeek
  );
  const endDate = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate() + 4
  );
  return {
    start: formatLocalDate(startDate),
    end: formatLocalDate(endDate),
  };
}

export function getCompletedSkillsCount(item: ChildWeeklyObservation): number {
  let count = 0;
  if (item.socialSkills) count += 1;
  if (item.cognitiveSkills) count += 1;
  if (item.motorSkills) count += 1;
  if (item.languageSkills) count += 1;
  return count;
}
