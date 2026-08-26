"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/auth-error";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { session, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && session) {
      router.replace("/home");
    }
  }, [authLoading, session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(translateAuthError(signInError.message));
          return;
        }
        router.replace("/home");
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) {
          setError(translateAuthError(signUpError.message));
          return;
        }
        if (data.session) {
          router.replace("/home");
        } else {
          setInfo("가입 확인 이메일을 보냈어요. 메일함을 확인한 뒤 로그인해 주세요.");
          setMode("signin");
        }
      }
    } catch {
      setError("인터넷 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center px-5 pb-24">
      <div className="text-xl leading-7 font-semibold">산책의 발견</div>
      <div className="mt-1 text-[15px] leading-[22px] text-ink-muted">
        {mode === "signin" ? "기록을 시작해요" : "새 계정을 만들어요"}
      </div>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3">
        <input
          type="email"
          required
          autoComplete="email"
          placeholder="이메일"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-[52px] rounded-md border border-line bg-paper-raised px-4 text-[15px] text-ink placeholder:text-ink-faint outline-none focus:border-moss focus:ring-[3px] focus:ring-moss-soft"
        />
        <input
          type="password"
          required
          minLength={6}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          placeholder="비밀번호"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-[52px] rounded-md border border-line bg-paper-raised px-4 text-[15px] text-ink placeholder:text-ink-faint outline-none focus:border-moss focus:ring-[3px] focus:ring-moss-soft"
        />

        {error && <p className="text-xs leading-4 text-danger">{error}</p>}
        {info && <p className="text-xs leading-4 text-moss">{info}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex h-[52px] items-center justify-center rounded-md bg-moss text-[15px] font-semibold text-paper-raised disabled:opacity-60"
        >
          {submitting ? "···" : mode === "signin" ? "로그인" : "가입하기"}
        </button>

        <div className="flex h-10 items-center justify-center gap-1.5 text-[13px]">
          <span className="text-ink-muted">
            {mode === "signin" ? "계정이 없나요?" : "이미 계정이 있나요?"}
          </span>
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === "signin" ? "signup" : "signin"));
              setError(null);
              setInfo(null);
            }}
            className="font-semibold text-moss"
          >
            {mode === "signin" ? "가입하기" : "로그인"}
          </button>
        </div>
      </form>
    </main>
  );
}
