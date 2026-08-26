"use client";

import { useEffect, useRef, useState } from "react";
import { resizeImageToWebp } from "@/lib/image";
import { getCurrentLocation, type Coords } from "@/lib/geolocation";
import { loadKakaoSdk, reverseGeocodeRegion } from "@/lib/kakao";
import { useCreateWalk } from "@/lib/hooks/useWalks";
import { MOOD_COLOR } from "@/lib/moods";
import type { CaptionResult, Tone } from "@/lib/types";

const TONE_LABEL: Record<Tone, string> = { plain: "담백", lyrical: "서정", poem: "시" };
const TONE_ORDER: Tone[] = ["plain", "lyrical", "poem"];

async function requestCaption(dataUrl: string, tone: Tone): Promise<CaptionResult | null> {
  try {
    const res = await fetch("/api/caption", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrl, tone }),
    });
    if (!res.ok) return null;
    return (await res.json()) as CaptionResult;
  } catch {
    return null;
  }
}

export function CaptureSheet({
  file,
  userId,
  onClose,
  onSaved,
}: {
  file: File;
  userId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [previewUrl] = useState(() => URL.createObjectURL(file));
  const [resizedBlob, setResizedBlob] = useState<Blob | null>(null);
  const [resizedDataUrl, setResizedDataUrl] = useState<string | null>(null);
  const [location, setLocation] = useState<Coords | null>(null);
  const [locationChecked, setLocationChecked] = useState(false);
  const [region, setRegion] = useState<string | null>(null);

  const [tone, setTone] = useState<Tone>(
    () => (typeof window !== "undefined" && (localStorage.getItem("caption_tone") as Tone)) || "lyrical"
  );
  const [aiResult, setAiResult] = useState<CaptionResult | null>(null);
  const [aiFailed, setAiFailed] = useState(false);
  const [aiLoading, setAiLoading] = useState(true);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [captionText, setCaptionText] = useState("");
  const [editing, setEditing] = useState(false);

  const [saveError, setSaveError] = useState<string | null>(null);
  const createWalk = useCreateWalk();
  const requestId = useRef(0);

  useEffect(() => {
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    getCurrentLocation().then((coords) => {
      setLocation(coords);
      setLocationChecked(true);
      if (coords) {
        loadKakaoSdk()
          .then((kakao) => reverseGeocodeRegion(kakao, coords.lat, coords.lng))
          .then((r) => setRegion(r))
          .catch(() => {});
      }
    });
  }, []);

  useEffect(() => {
    resizeImageToWebp(file).then(({ blob, dataUrl }) => {
      setResizedBlob(blob);
      setResizedDataUrl(dataUrl);
      runAi(dataUrl, tone);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  async function runAi(dataUrl: string, requestedTone: Tone) {
    const myRequest = ++requestId.current;
    setAiLoading(true);
    setSelectedIndex(null);
    setEditing(false);
    setCaptionText("");
    const result = await requestCaption(dataUrl, requestedTone);
    if (myRequest !== requestId.current) return; // stale response
    setAiLoading(false);
    setInitialLoadDone(true);
    if (result) {
      setAiResult(result);
      setAiFailed(false);
    } else {
      setAiResult(null);
      setAiFailed(true);
    }
  }

  function handleToneChange(next: Tone) {
    setTone(next);
    localStorage.setItem("caption_tone", next);
    if (resizedDataUrl) runAi(resizedDataUrl, next);
  }

  function selectCandidate(index: number, text: string) {
    if (selectedIndex === index) {
      setEditing(true);
      return;
    }
    setSelectedIndex(index);
    setCaptionText(text);
    setEditing(false);
  }

  const mood = aiResult?.mood ?? "평온";
  const tags = aiResult?.tags ?? [];
  const moodColor = MOOD_COLOR[mood];
  const canSave = captionText.trim().length > 0 && !createWalk.isPending;

  async function handleSave() {
    if (!resizedBlob || !captionText.trim()) return;
    setSaveError(null);
    try {
      await createWalk.mutateAsync({
        userId,
        imageBlob: resizedBlob,
        caption: captionText.trim(),
        tone,
        mood,
        tags,
        lat: location?.lat ?? null,
        lng: location?.lng ?? null,
        region,
      });
      onSaved();
    } catch {
      setSaveError("저장하지 못했어요. 다시 시도해 주세요.");
    }
  }

  // S5: initial processing view, shown until first AI response settles
  if (!initialLoadDone) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-paper px-5">
        <div className="flex h-14 flex-none items-center justify-end">
          <button type="button" onClick={onClose} className="text-xl text-ink-muted">
            ✕
          </button>
        </div>
        <div className="aspect-[4/5] w-full flex-none overflow-hidden rounded-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="선택한 사진" className="h-full w-full object-cover" />
        </div>
        <div className="flex flex-col gap-2.5 pt-7">
          <div className="skeleton h-[18px] w-[88%]" />
          <div className="skeleton h-[18px] w-[60%]" />
        </div>
        <div className="pt-6 text-[15px] leading-[22px] text-ink-muted">장면을 읽는 중…</div>
        {locationChecked && (
          <div className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-moss-soft px-3 py-2">
            <span className="h-1.5 w-1.5 rounded-full bg-moss" />
            <span className="text-xs font-medium text-moss">
              {location ? "위치를 확인했어요" : "위치 없이 저장돼요"}
            </span>
          </div>
        )}
      </div>
    );
  }

  // S6: caption selection sheet
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="absolute bottom-0 left-0 right-0 mx-auto max-h-[92vh] max-w-[480px] overflow-y-auto rounded-t-[20px] bg-paper-raised">
        <div className="flex justify-center py-2.5">
          <div className="h-1 w-9 rounded-full bg-line" />
        </div>

        <div
          className="flex h-[72px] items-center justify-between px-5 py-4"
          style={{ background: moodColor }}
        >
          <div className="flex flex-col gap-1">
            <div className="text-xs text-paper-raised/75">{mood}</div>
            <div className="text-[15px] font-semibold text-paper-raised">어떤 문장으로 남길까요?</div>
          </div>
          <div className="flex gap-1">
            {TONE_ORDER.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleToneChange(t)}
                className={`flex h-[26px] items-center rounded-full border border-paper-raised/40 px-2.5 text-xs text-paper-raised ${
                  tone === t ? "bg-paper-raised/16 font-semibold" : "font-normal"
                }`}
              >
                {TONE_LABEL[t]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 p-5">
          {aiLoading && (
            <>
              <div className="skeleton h-[70px] w-full" />
              <div className="skeleton h-[70px] w-full" />
              <div className="skeleton h-[70px] w-full" />
            </>
          )}

          {!aiLoading && aiFailed && (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-ink-muted">AI가 응답하지 않아 직접 입력해요</p>
              <textarea
                autoFocus
                value={captionText}
                onChange={(e) => setCaptionText(e.target.value)}
                placeholder="이 장면을 어떻게 기억하고 싶나요?"
                className="min-h-[100px] rounded-md border border-line p-4 font-caption text-lg leading-[34px] outline-none focus:border-moss"
              />
            </div>
          )}

          {!aiLoading &&
            !aiFailed &&
            aiResult?.captions.map((text, i) =>
              editing && selectedIndex === i ? (
                <textarea
                  key={i}
                  autoFocus
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  className="min-h-[70px] rounded-md p-4 font-caption text-lg leading-[34px] outline-none"
                  style={{ border: `1px solid ${moodColor}`, background: `${moodColor}1F` }}
                />
              ) : (
                <button
                  key={i}
                  type="button"
                  onClick={() => selectCandidate(i, text)}
                  className={`rounded-md p-4 text-left font-caption text-lg leading-[34px] ${
                    selectedIndex === i ? "" : "border border-line"
                  }`}
                  style={
                    selectedIndex === i
                      ? { border: `1px solid ${moodColor}`, background: `${moodColor}1F` }
                      : undefined
                  }
                >
                  {text}
                </button>
              )
            )}

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 py-1">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="flex h-[26px] items-center rounded-full border border-line px-2.5 text-xs text-ink-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {saveError && <p className="text-xs text-danger">{saveError}</p>}

          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="flex h-[52px] items-center justify-center rounded-md bg-moss text-[15px] font-semibold text-paper-raised transition-colors disabled:bg-line disabled:text-ink-faint"
          >
            {createWalk.isPending ? "저장하는 중…" : "저장하기"}
          </button>
        </div>
      </div>
    </div>
  );
}
