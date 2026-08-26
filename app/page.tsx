"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const MIN_DISPLAY_MS = 800;
const MAX_DISPLAY_MS = 1500;

function resolveTarget(session: unknown): string {
  const onboarded = localStorage.getItem("onboarding_completed") === "true";
  if (!onboarded) return "/onboarding";
  return session ? "/home" : "/login";
}

export default function SplashPage() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [minDisplayElapsed, setMinDisplayElapsed] = useState(false);
  const navigated = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinDisplayElapsed(true), MIN_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (navigated.current || loading || !minDisplayElapsed) return;
    navigated.current = true;
    router.replace(resolveTarget(session));
  }, [loading, minDisplayElapsed, session, router]);

  // safety net: never hang longer than MAX_DISPLAY_MS even if auth check stalls
  useEffect(() => {
    const hardTimer = setTimeout(() => {
      if (navigated.current) return;
      navigated.current = true;
      router.replace(resolveTarget(session));
    }, MAX_DISPLAY_MS);
    return () => clearTimeout(hardTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3.5">
      <div className="h-11 w-11 rounded-tl-full rounded-tr-full rounded-bl-full rounded-br-[4px] border-[1.5px] border-moss" />
      <div className="text-[28px] leading-9 font-bold tracking-tight">산책의 발견</div>
      <div className="text-xs leading-4 text-ink-faint">잠깐 걷고 오는 길</div>
    </main>
  );
}
