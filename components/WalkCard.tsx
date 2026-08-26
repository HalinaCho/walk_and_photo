"use client";

import { MOOD_COLOR } from "@/lib/moods";
import { formatWalkDate } from "@/lib/format";
import { useDeleteWalk } from "@/lib/hooks/useWalks";
import type { Walk } from "@/lib/types";

export function WalkCard({ walk }: { walk: Walk }) {
  const deleteWalk = useDeleteWalk();
  const moodColor = MOOD_COLOR[walk.mood];

  function handleDelete() {
    if (confirm("이 기록을 지울까요? 되돌릴 수 없어요")) {
      deleteWalk.mutate({ id: walk.id, imagePath: walk.imagePath });
    }
  }

  return (
    <div className="flex-none overflow-hidden rounded-md border border-line">
      <div className="relative aspect-[4/5] w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={walk.imageUrl}
          alt={walk.caption}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <button
          type="button"
          onClick={handleDelete}
          aria-label="기록 삭제"
          className="absolute right-3.5 top-3 flex h-8 w-8 items-center justify-center text-lg text-paper-raised/60"
        >
          ⋯
        </button>
      </div>
      <div className="flex flex-col gap-3.5 p-5" style={{ background: moodColor }}>
        <div className="whitespace-pre-line font-caption text-lg leading-8 text-paper-raised">
          {walk.caption}
        </div>
        {walk.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {walk.tags.map((tag) => (
              <span
                key={tag}
                className="flex h-[26px] items-center rounded-full border border-paper-raised/35 px-2.5 text-xs text-paper-raised/75"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-1">
          <div className="text-xs leading-4 text-paper-raised/75">
            {walk.mood}
            {walk.region ? ` · ${walk.region}` : ""} · {formatWalkDate(walk.takenAt)}
          </div>
          {walk.lat !== null && walk.lng !== null && (
            <div className="font-mono text-[11px] leading-[14px] text-paper-raised/45">
              {walk.lat.toFixed(4)}, {walk.lng.toFixed(4)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
