"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MOOD_COLOR } from "@/lib/moods";

const SLIDES = [
  { title: "찍기만 하세요", body: "마음에 든 장면을 담으면 그걸로 끝이에요." },
  {
    title: "문장은 맡겨두세요",
    body: "AI가 캡션과 태그를 붙여드려요. 마음에 안 들면 고치면 돼요.",
  },
  { title: "걸은 자리가 남아요", body: "찍은 위치가 지도에 핀으로 쌓여요." },
] as const;

function completeOnboarding(router: ReturnType<typeof useRouter>) {
  localStorage.setItem("onboarding_completed", "true");
  router.replace("/login");
}

function SlideVisual({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-10">
        <div className="w-[230px] -rotate-6 border border-line bg-paper-raised p-2.5">
          <div className="flex aspect-[4/5] w-full items-center justify-center bg-[repeating-linear-gradient(135deg,#E7E5DC_0px,#E7E5DC_6px,#F1EFE7_6px,#F1EFE7_12px)]">
            <span className="font-mono text-[11px] tracking-wide text-ink-faint">walk photo</span>
          </div>
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="relative h-[260px] w-[250px]">
          <div
            className="absolute left-0 top-6 w-[210px] -rotate-[5deg] p-5"
            style={{ background: MOOD_COLOR.따뜻 }}
          >
            <div className="font-caption text-lg leading-8 text-paper-raised">담벼락이 하루를 놓아주고</div>
          </div>
          <div
            className="absolute left-[22px] top-24 w-[210px] rotate-3 p-5"
            style={{ background: MOOD_COLOR.쓸쓸 }}
          >
            <div className="font-caption text-lg leading-8 text-paper-raised">골목 끝에 해가 앉았다</div>
          </div>
          <div
            className="absolute left-1.5 top-[168px] w-[210px] -rotate-2 p-5"
            style={{ background: MOOD_COLOR.몽환 }}
          >
            <div className="font-caption text-lg leading-8 text-paper-raised">오래 머물렀다</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center px-5">
      <div
        className="relative h-[300px] w-[300px] border border-line"
        style={{
          background:
            "repeating-linear-gradient(0deg,#EFEDE5 0px,#EFEDE5 1px,#F4F3EE 1px,#F4F3EE 28px), repeating-linear-gradient(90deg,#EFEDE5 0px,#EFEDE5 1px,#F4F3EE 1px,#F4F3EE 28px)",
        }}
      >
        <div
          className="absolute left-[54px] top-[86px] h-10 w-10 rounded-full border-[3px] bg-[repeating-linear-gradient(135deg,#E7E5DC_0px,#E7E5DC_4px,#F1EFE7_4px,#F1EFE7_8px)]"
          style={{ borderColor: MOOD_COLOR.쓸쓸 }}
        />
        <div
          className="absolute left-[168px] top-12 h-10 w-10 rounded-full border-[3px] bg-[repeating-linear-gradient(135deg,#E7E5DC_0px,#E7E5DC_4px,#F1EFE7_4px,#F1EFE7_8px)]"
          style={{ borderColor: MOOD_COLOR.따뜻 }}
        />
        <div
          className="absolute left-32 top-[184px] h-10 w-10 rounded-full border-[3px] bg-[repeating-linear-gradient(135deg,#E7E5DC_0px,#E7E5DC_4px,#F1EFE7_4px,#F1EFE7_8px)]"
          style={{ borderColor: MOOD_COLOR.평온 }}
        />
        <div className="absolute bottom-2.5 left-3 font-mono text-[11px] text-ink-faint">map</div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const isLast = index === SLIDES.length - 1;

  function goNext() {
    if (isLast) {
      completeOnboarding(router);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (delta < -40 && index < SLIDES.length - 1) setIndex((i) => i + 1);
    if (delta > 40 && index > 0) setIndex((i) => i - 1);
    touchStartX.current = null;
  }

  const slide = SLIDES[index];

  return (
    <main
      className="flex min-h-dvh flex-col"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex h-14 flex-none items-center justify-end px-5">
        {!isLast && (
          <button
            type="button"
            onClick={() => completeOnboarding(router)}
            className="text-[13px] font-medium text-ink-muted"
          >
            건너뛰기
          </button>
        )}
      </div>

      <SlideVisual index={index} />

      <div className="flex flex-col gap-3 px-5 pb-12">
        <h1 className="m-0 text-[28px] leading-9 font-bold">{slide.title}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{slide.body}</p>

        <div className="flex gap-1.5 py-3">
          {SLIDES.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-[18px] bg-moss" : "w-1.5 bg-line"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          className={`flex h-[52px] items-center justify-center rounded-md text-[15px] font-semibold transition-colors ${
            isLast ? "bg-moss text-paper-raised" : "border border-line text-ink"
          }`}
        >
          {isLast ? "시작하기" : "다음"}
        </button>
      </div>
    </main>
  );
}
