"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { useAuth } from "@/components/AuthProvider";
import { useWalks } from "@/lib/hooks/useWalks";
import { computeDashboardStats } from "@/lib/dashboard";
import { MOOD_COLOR } from "@/lib/moods";
import { supabase } from "@/lib/supabase/client";

const MIN_FONT = 14;
const MAX_FONT = 34;

// SVG fill attributes can't resolve CSS custom properties, so mirror --moss here.
const MOSS = "#3D5443";
const MOSS_MUTED = "rgba(61,84,67,0.55)";

export default function DashboardPage() {
  const router = useRouter();
  const { session } = useAuth();
  const { data: walks, isLoading } = useWalks(session?.user.id);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (isLoading) {
    return <main className="p-5" />;
  }

  const stats = computeDashboardStats(walks ?? []);
  const isEmpty = stats.total === 0;
  const isSparse = stats.total > 0 && stats.total < 3;

  const maxWeekday = Math.max(1, ...stats.weekdayCounts.map((d) => d.count));
  const tagMin = Math.min(...stats.tagFrequency.map((t) => t.count), 1);
  const tagMax = Math.max(...stats.tagFrequency.map((t) => t.count), 1);

  function tagFontSize(count: number) {
    if (tagMax === tagMin) return (MIN_FONT + MAX_FONT) / 2;
    return MIN_FONT + ((count - tagMin) / (tagMax - tagMin)) * (MAX_FONT - MIN_FONT);
  }

  return (
    <main className="flex min-h-full flex-col">
      <div className="flex h-14 flex-none items-center border-b border-line px-5">
        <span className="text-xl font-semibold leading-7">대시보드</span>
      </div>

      {isEmpty ? (
        <div className="flex flex-1 flex-col">
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <p className="text-[15px] text-ink-muted">기록이 쌓이면 여기에 통계가 나타나요</p>
          </div>
          <div className="px-5 pb-4 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="h-[52px] w-full rounded-md border border-line text-[15px] font-semibold"
            >
              로그아웃
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col">
          <div className="flex h-[100px] flex-none items-center bg-moss">
            <div className="flex flex-1 flex-col items-center gap-1">
              <span className="font-mono text-[40px] leading-[40px] text-paper-raised">{stats.total}</span>
              <span className="text-xs text-paper-raised/75">
                전체
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center gap-1">
              <span className="font-mono text-[40px] leading-[40px] text-paper-raised">{stats.thisMonth}</span>
              <span className="text-xs text-paper-raised/75">
                이번 달
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center gap-1">
              <span className="text-2xl font-bold leading-10 text-paper-raised">
                {stats.topMood ?? "-"}
              </span>
              <span className="text-xs text-paper-raised/75">
                가장 많은
              </span>
            </div>
          </div>

          {isSparse && (
            <p className="px-5 pt-3 text-xs text-ink-faint">아직 데이터가 적어요</p>
          )}

          <div className="flex flex-col gap-3.5 px-5 py-6">
            <div className="text-xl font-semibold leading-7">자주 담은 것</div>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-ink-muted">
              {stats.tagFrequency.map(({ tag, count }) => (
                <span key={tag} style={{ fontSize: tagFontSize(count), lineHeight: 1 }}>
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="mx-5 h-px bg-line" />

          <div className="flex flex-col gap-4 px-5 py-6">
            <div className="text-xl font-semibold leading-7">언제 걸었나</div>
            <div className="h-24 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.weekdayCounts} barCategoryGap="24%">
                  <Bar dataKey="count" radius={0}>
                    {stats.weekdayCounts.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.count === maxWeekday && maxWeekday > 0 ? MOSS : MOSS_MUTED}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex">
              {stats.weekdayCounts.map((d) => (
                <span key={d.day} className="flex-1 text-center font-mono text-[11px] text-ink-muted">
                  {d.day}
                </span>
              ))}
            </div>
          </div>

          <div className="mx-5 h-px bg-line" />

          <div className="flex flex-col gap-4 px-5 py-6">
            <div className="text-xl font-semibold leading-7">어떤 기분이었나</div>
            <div className="flex items-center gap-6">
              <div className="relative h-[132px] w-[132px] flex-none">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.moodDistribution}
                      dataKey="count"
                      nameKey="mood"
                      innerRadius={39}
                      outerRadius={66}
                      startAngle={90}
                      endAngle={-270}
                      stroke="none"
                    >
                      {stats.moodDistribution.map((entry) => (
                        <Cell key={entry.mood} fill={MOOD_COLOR[entry.mood]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5">
                  <span className="text-[15px] font-semibold">{stats.moodDistribution[0]?.mood}</span>
                  <span className="font-mono text-[15px] text-ink-muted">
                    {stats.moodDistribution[0]?.percent}%
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                {stats.moodDistribution.map((m) => (
                  <div key={m.mood} className="flex items-center gap-2 text-xs text-ink-muted">
                    <span className="h-2.5 w-2.5" style={{ background: MOOD_COLOR[m.mood] }} />
                    {m.mood} {m.percent}%
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-5 pb-4 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="h-[52px] w-full rounded-md border border-line text-[15px] font-semibold"
            >
              로그아웃
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
