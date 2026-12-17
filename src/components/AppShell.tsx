"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, getMode } from "@/lib/store";

const NAV = [
  { href: "/products", label: "Products" },
  { href: "/materials", label: "Raw materials" },
  { href: "/settings", label: "Company" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const isLogin = path.startsWith("/login");
  const [mode, setMode] = useState<"db" | "demo" | null>(null);
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getMode().then(async (m) => {
      if (!live) return;
      setMode(m);
      if (m === "demo") {
        if (isLogin) router.replace("/products");
        return;
      }
      if (isLogin) return;
      try {
        const me = await api<{ email: string | null }>("/api/auth/me");
        if (!live) return;
        setEmail(me.email);
        setAuthed(true);
      } catch {
        router.replace("/login");
      }
    });
    return () => {
      live = false;
    };
  }, [isLogin, router]);

  const ready = mode === "demo" ? !isLogin : mode === "db" && (isLogin || authed);

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    setAuthed(false);
    router.replace("/login");
  }

  return (
    <div className="min-h-screen">
      <header className="no-print bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Link href="/products" className="flex items-center gap-2.5">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <rect x="5" y="5" width="18" height="18" transform="rotate(45 14 14)" fill="none" stroke="#F97316" strokeWidth="2.5" />
              <path d="M14 9v7M14 19v1" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <span className="text-xl font-bold">SDS Studio</span>
            <span className="rounded-full border border-gray-600 px-2.5 py-0.5 text-xs text-gray-300">WHMIS 2015 · Canada</span>
          </Link>
          {!isLogin && (
            <nav className="flex flex-wrap items-center gap-5 text-sm">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className={path.startsWith(n.href) ? "font-semibold text-white" : "text-gray-300 hover:text-white"}
                >
                  {n.label}
                </Link>
              ))}
              {mode === "db" && email && (
                <button onClick={signOut} className="text-gray-300 hover:text-white">
                  Sign out
                </button>
              )}
            </nav>
          )}
        </div>
      </header>
      {mode === "demo" && (
        <div className="no-print border-b border-orange-200 bg-orange-50 px-5 py-2 text-center text-sm text-orange-900">
          Demo mode: data is saved in this browser only. Add MONGODB_URI to <code>.env.local</code> to use the database.
        </div>
      )}
      <main className="mx-auto max-w-6xl px-5 py-8">{ready ? children : <p className="text-gray-600">Loading…</p>}</main>
    </div>
  );
}
