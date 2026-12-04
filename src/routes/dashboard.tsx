import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { MessageCircle, FileText, Package, Download, Printer } from "lucide-react";
import { tiersFor } from "@/lib/kalacart";

import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fallbackImage, formatINR, WHATSAPP_SANDBOX_NUMBER, type Product } from "@/lib/kalacart";
import { listDashboardProducts, listRfqs, publishProduct, updateProduct } from "@/lib/kalacart.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Seller Dashboard | KalaCart" },
      {
        name: "description",
        content:
          "Review artisan listings, publish drafts created from WhatsApp photos, track orders, and manage B2B RFQs.",
      },
      { property: "og:title", content: "Seller Dashboard | KalaCart" },
      { property: "og:description", content: "Manage artisan listings and track orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

type Row = Product & { order_count: number };

function Dashboard() {
  const queryClient = useQueryClient();
  const fetchRows = useServerFn(listDashboardProducts);
  const fetchRfqs = useServerFn(listRfqs);
  const publish = useServerFn(publishProduct);
  const update = useServerFn(updateProduct);
  const [activeTab, setActiveTab] = useState<"listings" | "rfqs">("listings");
  const [editing, setEditing] = useState<Row | null>(null);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["dashboard-products"],
    queryFn: async () => (await fetchRows()) as unknown as Row[],
  });

  const rfqQuery = useQuery({
    queryKey: ["dashboard-rfqs"],
    queryFn: async () => await fetchRfqs(),
  });

  const publishMutation = useMutation({
    mutationFn: async (id: string) => publish({ data: { id } }),
    onSuccess: () => {
      toast.success("Listing published — it's live in the shop now.");
      void queryClient.invalidateQueries({ queryKey: ["dashboard-products"] });
      void queryClient.invalidateQueries({ queryKey: ["products", "published"] });
    },
    onError: () => toast.error("Couldn't publish that listing. Please try again."),
  });

  const rows = data ?? [];
  const rfqs = rfqQuery.data ?? [];

  function exportCatalogCsv() {
    const published = rows.filter((r) => r.status === "published");
    const headers = [
      "Title",
      "Category",
      "Materials",
      "Sizes",
      "Price (INR)",
      "MOQ",
      "Tier Prices",
      "Seller Name",
      "Seller Location",
      "Image URL",
    ];
    const csvRows = published.map((p) => {
      const tiers = tiersFor(p).map((t) => `${t.min}+:@${t.price}`).join("; ");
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
    const csvContent = [headers.join(","), ...csvRows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `kalacart-gem-ondc-catalog-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("GeM / ONDC-ready catalog CSV downloaded!");
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold sm:text-4xl">Seller dashboard</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Manage product listings, drafts created from WhatsApp photos, and B2B quote requests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={exportCatalogCsv} variant="outline" size="sm" className="rounded-full gap-1.5">
              <Download className="h-4 w-4" /> Export GeM / ONDC Catalog
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5">
              <Link to="/catalog">
                <Printer className="h-4 w-4" /> Print Catalog
              </Link>
            </Button>

            <div className="flex rounded-full border border-border bg-card p-1">
              <button
                onClick={() => setActiveTab("listings")}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  activeTab === "listings"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Listings ({rows.length})
              </button>
              <button
                onClick={() => setActiveTab("rfqs")}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  activeTab === "rfqs"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                RFQ Inbox ({rfqs.length})
              </button>
            </div>
          </div>
        </div>

        {activeTab === "listings" ? (
          <>
            {isError ? (
              <div className="mt-10 rounded-xl border border-border bg-card p-12 text-center">
                <p className="font-serif text-lg font-semibold">We couldn't load your listings</p>
                <Button onClick={() => void refetch()} className="mt-5 rounded-full px-8">
                  {isFetching ? "Retrying…" : "Try again"}
                </Button>
              </div>
            ) : isLoading ? (
              <div className="mt-8 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <div className="mt-10 rounded-xl border border-dashed border-border bg-card p-14 text-center">
                <p className="font-serif text-xl font-semibold">No listings yet</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Artisans send a photo on WhatsApp and their draft listing appears right here.
                </p>
              </div>
            ) : (
              <div className="mt-8 overflow-x-auto rounded-xl border border-border bg-card shadow-[var(--shadow-soft)]">
                <table className="w-full min-w-[860px] text-sm">
                  <thead className="border-b border-border bg-secondary text-left">
                    <tr>
                      <th className="p-4 font-semibold">Product</th>
                      <th className="p-4 font-semibold">Category</th>
                      <th className="p-4 font-semibold">Price</th>
                      <th className="p-4 font-semibold">Status</th>
                      <th className="p-4 font-semibold">Orders</th>
                      <th className="p-4 font-semibold">Created</th>
                      <th className="p-4 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id} className="border-b border-border last:border-0">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={row.image_url || fallbackImage(row)}
                              alt={row.title}
                              className="h-12 w-12 rounded-lg object-cover"
                            />
                            <div>
                              <p className="font-medium">{row.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {row.seller_name} · {row.seller_location}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground">{row.category}</td>
                        <td className="p-4 font-medium">{formatINR(Number(row.price))}</td>
                        <td className="p-4">
                          <span
                            className={cn(
                              "rounded-full px-3 py-1 text-xs font-semibold",
                              row.status === "published"
                                ? "bg-primary text-primary-foreground"
                                : "bg-gold text-gold-foreground",
                            )}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="p-4">{row.order_count}</td>
                        <td className="p-4 text-muted-foreground">
                          {new Date(row.created_at).toLocaleDateString("en-IN")}
                        </td>
                        <td className="p-4">
                          {row.status === "draft" ? (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                className="rounded-full"
                                disabled={publishMutation.isPending}
                                onClick={() => publishMutation.mutate(row.id)}
                              >
                                Publish
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-full"
                                onClick={() => setEditing(row)}
                              >
                                Edit
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">Live</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <>
            {rfqQuery.isLoading ? (
              <div className="mt-8 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : rfqs.length === 0 ? (
              <div className="mt-10 rounded-xl border border-dashed border-border bg-card p-14 text-center">
                <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 font-serif text-xl font-semibold">No quote requests yet</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Business buyers requesting wholesale quotes for products will appear here.
                </p>
              </div>
            ) : (
              <div className="mt-8 overflow-x-auto rounded-xl border border-border bg-card shadow-[var(--shadow-soft)]">
                <table className="w-full min-w-[900px] text-sm">
                  <thead className="border-b border-border bg-secondary text-left">
                    <tr>
                      <th className="p-4 font-semibold">Code / Buyer</th>
                      <th className="p-4 font-semibold">Product</th>
                      <th className="p-4 font-semibold">Qty / City</th>
                      <th className="p-4 font-semibold">Needed By</th>
                      <th className="p-4 font-semibold">Status & Quoted</th>
                      <th className="p-4 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rfqs.map((rfq) => {
                      const prod = rfq.products as unknown as { title: string; seller_phone: string; price: number } | null;
                      const waUrl = `https://wa.me/${WHATSAPP_SANDBOX_NUMBER}?text=${encodeURIComponent(`QUOTE ${rfq.short_code} `)}`;
                      return (
                        <tr key={rfq.id} className="border-b border-border last:border-0">
                          <td className="p-4">
                            <div>
                              <span className="font-mono font-bold text-primary">{rfq.short_code}</span>
                              <p className="font-medium mt-0.5">{rfq.company_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {rfq.contact_name} ({rfq.contact_phone})
                              </p>
                            </div>
                          </td>
                          <td className="p-4 font-medium">
                            {prod?.title ?? "Product"}
                          </td>
                          <td className="p-4">
                            <p className="font-semibold">{rfq.quantity} units</p>
                            <p className="text-xs text-muted-foreground">{rfq.delivery_city}</p>
                          </td>
                          <td className="p-4 text-muted-foreground">{rfq.needed_by}</td>
                          <td className="p-4">
                            <span
                              className={cn(
                                "inline-block rounded-full px-3 py-1 text-xs font-semibold",
                                rfq.status === "accepted"
                                  ? "bg-emerald-500/10 text-emerald-600"
                                  : rfq.status === "quoted"
                                  ? "bg-primary/10 text-primary"
                                  : "bg-amber-500/10 text-amber-600",
                              )}
                            >
                              {rfq.status}
                            </span>
                            {rfq.quoted_price && (
                              <p className="text-xs font-medium text-foreground mt-1">
                                {formatINR(Number(rfq.quoted_price))} /unit
                              </p>
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <Button asChild size="sm" variant="outline" className="rounded-full">
                                <Link to="/rfq/$code" params={{ code: rfq.short_code }}>
                                  View
                                </Link>
                              </Button>
                              <Button asChild size="sm" className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white">
                                <a href={waUrl} target="_blank" rel="noreferrer">
                                  <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> WhatsApp Quote
                                </a>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      <EditDialog
        row={editing}
        onClose={() => setEditing(null)}
        onSave={async (values) => {
          try {
            await update({ data: values });
            toast.success("Listing updated");
            setEditing(null);
            void queryClient.invalidateQueries({ queryKey: ["dashboard-products"] });
          } catch (error) {
            console.error(error);
            toast.error("Couldn't save those changes. Please try again.");
          }
        }}
      />
    </PageShell>
  );
}

type EditValues = {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  seller_name: string;
  seller_location: string;
  materials: string[];
  size_options: string[];
};

function EditDialog({
  row,
  onClose,
  onSave,
}: {
  row: Row | null;
  onClose: () => void;
  onSave: (values: EditValues) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);

  if (!row) return null;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif">Edit listing</DialogTitle>
        </DialogHeader>

        <form
          id="edit-listing"
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const fd = new FormData(event.currentTarget);
            setSaving(true);
            await onSave({
              id: row.id,
              title: String(fd.get("title") ?? "").trim(),
              description: String(fd.get("description") ?? "").trim(),
              category: String(fd.get("category") ?? "").trim(),
              price: Number(fd.get("price")),
              seller_name: String(fd.get("seller_name") ?? "").trim(),
              seller_location: String(fd.get("seller_location") ?? "").trim(),
              materials: String(fd.get("materials") ?? "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              size_options: String(fd.get("size_options") ?? "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            });
            setSaving(false);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" defaultValue={row.title} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" rows={4} defaultValue={row.description} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input id="category" name="category" defaultValue={row.category} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Price (₹)</Label>
              <Input id="price" name="price" type="number" defaultValue={Number(row.price)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seller_name">Artisan name</Label>
              <Input id="seller_name" name="seller_name" defaultValue={row.seller_name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seller_location">Location</Label>
              <Input id="seller_location" name="seller_location" defaultValue={row.seller_location} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="materials">Materials (comma separated)</Label>
            <Input id="materials" name="materials" defaultValue={row.materials.join(", ")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="size_options">Sizes (comma separated)</Label>
            <Input id="size_options" name="size_options" defaultValue={row.size_options.join(", ")} />
          </div>
        </form>

        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="edit-listing" className="rounded-full" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
