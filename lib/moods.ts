import type { Mood } from "./types";

export const MOODS: Mood[] = ["평온", "설렘", "쓸쓸", "따뜻", "활기", "몽환"];

export const MOOD_COLOR: Record<Mood, string> = {
  평온: "#3C5A55",
  설렘: "#7A4152",
  쓸쓸: "#43526B",
  따뜻: "#7A4E2E",
  활기: "#6B5B22",
  몽환: "#524A73",
};

export function isMood(value: string): value is Mood {
  return (MOODS as string[]).includes(value);
}
