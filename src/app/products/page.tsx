"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { classify } from "@/lib/classify";
import { store } from "@/lib/store";
import type { Product, RawMaterial } from "@/lib/types";
import Pictogram from "@/components/Pictogram";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([store.listProducts(), store.listMaterials()])
      .then(([p, m]) => {
        setProducts(p);
        setMaterials(m);
      })
      .catch((e) => setError(String(e.message ?? e)));
  }, []);

  const rows = useMemo(
    () => (products ?? []).map((p) => ({ p, c: classify(p.ingredients, materials) })),
    [products, materials],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-gray-600">Each product gets its own safety data sheet, in English and French.</p>
        </div>
        <Link href="/products/new" className="btn-primary">New product</Link>
      </div>

      {error && <p className="text-red-700" role="alert">{error}</p>}
      {products === null && !error && <p className="text-gray-600">Loading…</p>}
      {products?.length === 0 && (
        <div className="card text-center">
          <p className="mb-4 text-gray-700">No products yet. Add your first one to build its SDS.</p>
          <Link href="/products/new" className="btn-primary">New product</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ p, c }) => (
          <Link key={p.id} href={`/products/${p.id}`} className="card flex gap-4 hover:border-gray-400">
            <div className="shrink-0">
              {c.pictograms[0] ? (
                <Pictogram code={c.pictograms[0]} size={64} />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-600">None</div>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">{p.name}</h2>
              <p className="text-sm text-gray-600">{p.product_code || "No code"} · {p.ingredients.length} ingredients</p>
              <p className={`mt-1 text-sm font-semibold ${c.signalWord === "Danger" ? "text-red-700" : "text-gray-800"}`}>
                {c.signalWord ?? "Not classified"}
                {c.hStatements.length > 0 && <span className="font-normal text-gray-600"> · {c.hStatements.join(", ")}</span>}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
