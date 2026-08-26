"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/home", label: "홈", icon: "home" },
  { href: "/map", label: "지도", icon: "map" },
  { href: "/dashboard", label: "대시보드", icon: "dashboard" },
] as const;

function TabIcon({ icon, active }: { icon: (typeof TABS)[number]["icon"]; active: boolean }) {
  const color = active ? "var(--moss)" : "var(--ink-faint)";
  if (icon === "home") {
    return <div className="h-3.5 w-3.5 border-[1.5px]" style={{ borderColor: color }} />;
  }
  if (icon === "map") {
    return (
      <div className="h-3.5 w-3.5 rotate-45 border-[1.5px]" style={{ borderColor: color }} />
    );
  }
  return (
    <div className="flex h-3.5 items-end justify-center gap-[3px]">
      <div className="h-2 w-[3px]" style={{ background: color }} />
      <div className="h-3.5 w-[3px]" style={{ background: color }} />
      <div className="h-[11px] w-[3px]" style={{ background: color }} />
    </div>
  );
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="flex h-14 flex-none items-center border-t border-line bg-paper-raised"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className="flex flex-1 flex-col items-center gap-[3px]"
          >
            <div
              className={`flex h-7 w-14 items-center justify-center rounded-full ${
                active ? "bg-moss-soft" : ""
              }`}
            >
              <TabIcon icon={tab.icon} active={active} />
            </div>
            <span
              className="text-[11px]"
              style={{ color: active ? "var(--moss)" : "var(--ink-faint)", fontWeight: active ? 500 : 400 }}
            >
              {tab.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
