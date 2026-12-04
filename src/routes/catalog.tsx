import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Printer, Download, ExternalLink } from "lucide-react";

import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { fallbackImage, formatINR, tiersFor, type Product } from "@/lib/kalacart";

export const Route = createFileRoute("/catalog")({
  head: () => ({
    meta: [
      { title: "GeM / ONDC-Ready Catalog | KalaCart" },
      { name: "description", content: "Printable and exportable wholesale artisan catalog ready for GeM and ONDC." },
    ],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["published-products-catalog"],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("status", "published")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as Product[];
    },
  });

  const products = data ?? [];

  function downloadCsv() {
    const headers = [
      "Title",
      "Category",
      "Materials",
      "Sizes",
      "Base Price (INR)",
      "MOQ",
      "Tier Prices",
      "Seller Name",
      "Seller Location",
      "Image URL",
    ];

    const rows = products.map((p) => {
      const tiers = tiersFor(p)
        .map((t) => `${t.min}+:@${t.price}`)
        .join("; ");
      return [
        `"${p.title.replace(/"/g, '""')}"`,
        `"${p.category}"`,
        `"${p.materials.join(", ")}"`,
        `"${p.size_options.join(", ")}"`,
        p.price,
        p.moq ?? 10,
        `"${tiers}"`,
        `"${p.seller_name.replace(/"/g, '""')}"`,
        `"${p.seller_location.replace(/"/g, '""')}"`,
        `"${p.image_url ?? ""}"`,
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `kalacart-gem-ondc-catalog-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 print:p-0 print:max-w-none">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              GeM / ONDC-Ready Catalog
            </span>
            <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">Wholesale Craft Catalog</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Standardized catalog compliant with Government e-Marketplace (GeM) and ONDC buyer protocols.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={downloadCsv} variant="outline" className="rounded-full gap-2">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button onClick={() => window.print()} className="rounded-full gap-2">
              <Printer className="h-4 w-4" /> Print / Save PDF
            </Button>
          </div>
        </div>

        {/* Print header */}
        <div className="hidden print:block mb-8 text-center border-b pb-6">
          <h1 className="font-serif text-3xl font-bold">KalaCart Artisan Collective</h1>
          <p className="text-sm text-muted-foreground mt-1">GeM / ONDC-Ready Verified Wholesale Catalog — {new Date().toLocaleDateString("en-IN")}</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-14 text-center">
            <p className="font-serif text-xl font-semibold">No published products in catalog</p>
          </div>
        ) : (
          <div className="space-y-6">
            {products.map((p, idx) => {
              const tiers = tiersFor(p);
              return (
                <div
                  key={p.id}
                  className="overflow-hidden rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] print:shadow-none print:border-neutral-300 print:break-inside-avoid"
                >
                  <div className="grid gap-6 sm:grid-cols-[120px_1fr]">
                    <img
                      src={p.image_url || fallbackImage(p)}
                      alt={p.title}
                      className="h-28 w-28 rounded-lg object-cover border"
                    />
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Item #{idx + 1} · {p.category}
                          </span>
                          <h2 className="font-serif text-xl font-bold">{p.title}</h2>
                        </div>
                        <div className="text-right">
                          <p className="font-serif text-xl font-bold text-primary">{formatINR(Number(p.price))}</p>
                          <p className="text-xs text-muted-foreground">MOQ: {p.moq ?? 10} units</p>
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>

                      <div className="grid gap-4 sm:grid-cols-3 pt-2 text-xs border-t border-border">
                        <div>
                          <span className="font-semibold text-foreground">Maker:</span> {p.seller_name} ({p.seller_location})
                        </div>
                        <div>
                          <span className="font-semibold text-foreground">Materials:</span> {p.materials.join(", ")}
                        </div>
                        <div>
                          <span className="font-semibold text-foreground">Bulk Tiers:</span>{" "}
                          {tiers.map((t) => `${t.min}+: ${formatINR(t.price)}`).join(" | ")}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageShell>
  );
}
