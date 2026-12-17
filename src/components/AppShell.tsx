"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEMO_MODE, supabase } from "@/lib/store";

const NAV = [
  { href: "/products", label: "Products" },
  { href: "/materials", label: "Raw materials" },
  { href: "/settings", label: "Company" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const isLogin = path.startsWith("/login");
  const [ready, setReady] = useState(DEMO_MODE || isLogin);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (DEMO_MODE || isLogin) return;
    (async () => {
      const sb = supabase();
      const { data } = await sb.auth.getUser();
      if (!data.user) return router.replace("/login");
      const { data: row } = await sb.from("users").select("company_id").eq("id", data.user.id).maybeSingle();
      if (!row) return router.replace("/login?step=company");
      setEmail(data.user.email ?? null);
      setReady(true);
    })();
  }, [isLogin, router]);

  async function signOut() {
    await supabase().auth.signOut();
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
              {!DEMO_MODE && email && (
                <button onClick={signOut} className="text-gray-300 hover:text-white">
                  Sign out
                </button>
              )}
            </nav>
          )}
        </div>
      </header>
      {DEMO_MODE && (
        <div className="no-print border-b border-orange-200 bg-orange-50 px-5 py-2 text-center text-sm text-orange-900">
          Demo mode: data is saved in this browser only. Add your Supabase keys to <code>.env.local</code> to use the database.
        </div>
      )}
      <main className="mx-auto max-w-6xl px-5 py-8">{ready ? children : <p className="text-gray-600">Loading…</p>}</main>
    </div>
  );
}
