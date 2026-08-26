"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useWalks } from "@/lib/hooks/useWalks";
import { loadKakaoSdk } from "@/lib/kakao";
import { MOOD_COLOR } from "@/lib/moods";
import { formatWalkDate } from "@/lib/format";
import type { Walk } from "@/lib/types";

const SEOUL_CITY_HALL = { lat: 37.5665, lng: 126.978 };

export default function MapPage() {
  const { session } = useAuth();
  const { data: walks } = useWalks(session?.user.id);

  const mapRef = useRef<HTMLDivElement>(null);
  const [sdkError, setSdkError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [selectedWalk, setSelectedWalk] = useState<Walk | null>(null);

  const walksWithLocation = (walks ?? []).filter((w) => w.lat !== null && w.lng !== null);
  const noLocationCount = (walks?.length ?? 0) - walksWithLocation.length;

  useEffect(() => {
    if (!mapRef.current) return;
    let cancelled = false;

    loadKakaoSdk()
      .then((kakao) => {
        if (cancelled || !mapRef.current) return;
        setSdkError(false);

        const center = walksWithLocation[0]
          ? new kakao.maps.LatLng(walksWithLocation[0].lat, walksWithLocation[0].lng)
          : new kakao.maps.LatLng(SEOUL_CITY_HALL.lat, SEOUL_CITY_HALL.lng);

        const map = new kakao.maps.Map(mapRef.current, { center, level: 5 });
        map.setZoomable(true);
        map.setDraggable(true);

        if (walksWithLocation.length === 0) return;

        const bounds = new kakao.maps.LatLngBounds();
        walksWithLocation.forEach((walk) => {
          const position = new kakao.maps.LatLng(walk.lat!, walk.lng!);
          bounds.extend(position);

          const el = document.createElement("div");
          el.style.width = "40px";
          el.style.height = "40px";
          el.style.borderRadius = "999px";
          el.style.border = `3px solid ${MOOD_COLOR[walk.mood]}`;
          el.style.outline = "1px solid #FBFAF7";
          el.style.boxSizing = "border-box";
          el.style.overflow = "hidden";
          el.style.cursor = "pointer";
          el.style.backgroundImage = `url(${walk.imageUrl})`;
          el.style.backgroundSize = "cover";
          el.style.backgroundPosition = "center";
          el.addEventListener("click", () => setSelectedWalk(walk));

          new kakao.maps.CustomOverlay({
            position,
            content: el,
            map,
            yAnchor: 0.5,
          });
        });

        map.setBounds(bounds);
      })
      .catch(() => {
        if (!cancelled) setSdkError(true);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walksWithLocation.length, retryKey]);

  return (
    <main className="flex min-h-full flex-col">
      <div className="flex h-14 flex-none items-center justify-between border-b border-line px-5">
        <span className="text-xl font-semibold leading-7">지도</span>
        {noLocationCount > 0 && (
          <span className="flex h-[26px] items-center rounded-full bg-moss-soft px-2.5 text-xs font-medium text-moss">
            위치 없음 {noLocationCount}개
          </span>
        )}
      </div>

      <div className="relative flex-1">
        {sdkError ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="text-[15px] text-ink-muted">지도를 불러오지 못했어요</p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="h-11 rounded-md border border-line px-5 text-sm font-semibold"
            >
              다시 시도
            </button>
          </div>
        ) : (
          <div ref={mapRef} className="h-full w-full" />
        )}

        {selectedWalk && (
          <div className="absolute bottom-5 left-5 right-5 flex overflow-hidden rounded-md border border-line">
            <div
              className="h-24 w-24 flex-none bg-cover bg-center"
              style={{ backgroundImage: `url(${selectedWalk.imageUrl})` }}
            />
            <div
              className="flex flex-1 flex-col justify-center gap-2 p-4"
              style={{ background: MOOD_COLOR[selectedWalk.mood] }}
            >
              <div className="font-caption text-lg leading-[26px] text-paper-raised">
                {selectedWalk.caption}
              </div>
              <div className="text-xs text-paper-raised/75">
                {selectedWalk.mood} · {formatWalkDate(selectedWalk.takenAt)}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
