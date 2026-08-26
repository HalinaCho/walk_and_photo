const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function formatWalkDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const time = `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) return `오늘 ${time}`;
  if (isSameDay(date, yesterday)) return `어제 ${time}`;

  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]}) ${time}`;
}

export function formatMonthIndex(iso: string): string {
  return (new Date(iso).getMonth() + 1).toString().padStart(2, "0");
}
