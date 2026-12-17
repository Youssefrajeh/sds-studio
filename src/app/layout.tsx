import type { Metadata } from "next";
import "./globals.css";
import { Suspense } from "react";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "SDS Studio",
  description: "WHMIS safety data sheets for small Canadian manufacturers",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <Suspense fallback={null}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
