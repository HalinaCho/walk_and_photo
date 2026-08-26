"use client";

import { useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useWalks } from "@/lib/hooks/useWalks";
import { WalkCard } from "@/components/WalkCard";
import { CaptureSheet } from "@/components/CaptureSheet";
import { formatMonthIndex } from "@/lib/format";
import type { Walk } from "@/lib/types";

export default function HomePage() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { data: walks, isLoading } = useWalks(userId);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function openPicker() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setPendingFile(file);
    e.target.value = "";
  }

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  }

  const walksWithDividers = useMemo(() => {
    return (walks ?? []).reduce<{ walk: Walk; month: string; showDivider: boolean }[]>(
      (acc, walk) => {
        const month = formatMonthIndex(walk.takenAt);
        const previousMonth = acc[acc.length - 1]?.month ?? null;
        acc.push({ walk, month, showDivider: month !== previousMonth });
        return acc;
      },
      []
    );
  }, [walks]);

  return (
    <main className="flex min-h-full flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex h-14 flex-none items-center border-b border-line px-5">
        <span className="text-xl font-semibold leading-7">산책의 발견</span>
      </div>

      <div className="flex flex-1 flex-col gap-5 px-5 pt-5">
        <button
          type="button"
          onClick={openPicker}
          className="flex h-[88px] flex-none items-center justify-center gap-2.5 rounded-md bg-moss"
        >
          <span className="text-xl leading-none text-paper-raised">＋</span>
          <span className="text-[15px] font-semibold text-paper-raised">새로 추가하기</span>
        </button>

        {isLoading && (
          <div className="flex flex-col gap-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton aspect-[4/5] w-full" />
            ))}
          </div>
        )}

        {!isLoading && walks?.length === 0 && (
          <div className="flex flex-1 flex-col items-center gap-4 pt-[22vh]">
            <div className="h-20 w-20 rounded-tl-full rounded-tr-full rounded-bl-full rounded-br-md border-[1.5px] border-ink-faint" />
            <div className="text-xl font-semibold leading-7">아직 기록이 없어요</div>
            <p className="text-center text-[15px] leading-[22px] text-ink-muted">
              산책하다 마음에 든 장면을
              <br />한 장 남겨보세요
            </p>
            <button
              type="button"
              onClick={openPicker}
              className="mt-2 h-[52px] w-full rounded-md bg-moss text-[15px] font-semibold text-paper-raised"
            >
              첫 기록 남기기
            </button>
          </div>
        )}

        {!isLoading && walks && walks.length > 0 && (
          <div className="flex flex-col gap-5 pb-6">
            {walksWithDividers.map(({ walk, month, showDivider }) => (
              <div key={walk.id} className="flex flex-col gap-5">
                {showDivider && (
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[40px] leading-[40px] text-moss">{month}</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                )}
                <WalkCard walk={walk} />
              </div>
            ))}
          </div>
        )}
      </div>

      {pendingFile && userId && (
        <CaptureSheet
          file={pendingFile}
          userId={userId}
          onClose={() => setPendingFile(null)}
          onSaved={() => {
            setPendingFile(null);
            showToast("기록했어요");
          }}
        />
      )}

      {toast && (
        <div
          className="fixed left-1/2 z-[60] -translate-x-1/2 rounded-md bg-ink/95 px-4 py-2.5 text-sm text-white"
          style={{ bottom: "calc(56px + env(safe-area-inset-bottom) + 16px)" }}
        >
          {toast}
        </div>
      )}
    </main>
  );
}
