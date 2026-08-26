import { MOODS } from "@/lib/moods";
import type { Mood, Walk } from "@/lib/types";

const WEEKDAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"];

export interface DashboardStats {
  total: number;
  thisMonth: number;
  topMood: Mood | null;
  tagFrequency: { tag: string; count: number }[];
  weekdayCounts: { day: string; count: number }[];
  moodDistribution: { mood: Mood; count: number; percent: number }[];
}

export function computeDashboardStats(walks: Walk[]): DashboardStats {
  const now = new Date();
  const total = walks.length;
  const thisMonth = walks.filter((w) => {
    const d = new Date(w.takenAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;

  const moodCounts = new Map<Mood, number>();
  const tagCounts = new Map<string, number>();
  const weekdayRaw = [0, 0, 0, 0, 0, 0, 0]; // Mon..Sun

  for (const walk of walks) {
    moodCounts.set(walk.mood, (moodCounts.get(walk.mood) ?? 0) + 1);
    for (const tag of walk.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
    const jsDay = new Date(walk.takenAt).getDay(); // 0=Sun..6=Sat
    const mondayIndex = (jsDay + 6) % 7; // 0=Mon..6=Sun
    weekdayRaw[mondayIndex] += 1;
  }

  let topMood: Mood | null = null;
  let topMoodCount = 0;
  for (const mood of MOODS) {
    const count = moodCounts.get(mood) ?? 0;
    if (count > topMoodCount) {
      topMoodCount = count;
      topMood = mood;
    }
  }

  const tagFrequency = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([tag, count]) => ({ tag, count }));

  const weekdayCounts = WEEKDAY_LABELS.map((day, i) => ({ day, count: weekdayRaw[i] }));

  const moodDistribution = MOODS.map((mood) => {
    const count = moodCounts.get(mood) ?? 0;
    return { mood, count, percent: total > 0 ? Math.round((count / total) * 100) : 0 };
  }).filter((m) => m.count > 0);

  return { total, thisMonth, topMood, tagFrequency, weekdayCounts, moodDistribution };
}
