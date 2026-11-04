import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Calendar, MapPin, Package, Phone, User, FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { fallbackImage, formatINR, type Product } from "@/lib/kalacart";
import { createRfq } from "@/lib/kalacart.functions";

type Search = { product?: string; qty?: string };

export const Route = createFileRoute("/rfq/new")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    product: typeof search["product"] === "string" ? (search["product"] as string) : undefined,
    qty: typeof search["qty"] === "string" ? (search["qty"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Request Bulk Quote (RFQ) | KalaCart" },
      { name: "description", content: "Request wholesale pricing and custom quotes directly from rural Indian artisans." },
    ],
  }),
  component: NewRfqPage,
});

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{2}$/;

function NewRfqPage() {
  const search = useSearch({ strict: false }) as Search;
  const navigate = useNavigate();
  const createQuote = useServerFn(createRfq);

  const productId = search.product;
  const initialQty = search.qty ? parseInt(search.qty, 10) : undefined;

  const { data: product, isLoading: productLoading } = useQuery({
    queryKey: ["product", productId],
    enabled: Boolean(productId),
    queryFn: async (): Promise<Product | null> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", productId!)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (data as Product | null) ?? null;
    },
  });

  const moq = product?.moq ?? 10;
  const [quantity, setQuantity] = useState<number>(initialQty && initialQty >= moq ? initialQty : moq);
  const [companyName, setCompanyName] = useState("");
  const [gstin, setGstin] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [neededBy, setNeededBy] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      if (!productId) throw new Error("Please select a product to request a quote for.");
      if (quantity < moq) throw new Error(`Quantity must be at least the Minimum Order Quantity (${moq} units).`);
      if (gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase())) {
        throw new Error("Invalid GSTIN format. Example format: 22AAAAA0000A1Z5");
      }

      const res = await createQuote({
        data: {
          productId,
          companyName,
          gstin: gstin.trim().toUpperCase(),
          contactName,
          contactPhone,
          quantity,
          neededBy,
          deliveryCity,
          notes: notes || undefined,
        },
      });
      return res;
    },
    onSuccess: (res) => {
      toast.success("Quote request submitted successfully!");
      void navigate({ to: "/rfq/$code", params: { code: res.shortCode } });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to submit quote request.");
    },
  });

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">B2B Wholesale</p>
          <h1 className="font-serif text-3xl font-bold sm:text-4xl">Request for Quote (RFQ)</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Submit your bulk requirements directly to the artisan. You'll receive a custom quote over WhatsApp and email.
          </p>
        </div>

        {productId && (
          <div className="mb-8 rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-soft)] sm:p-6">
            {productLoading ? (
              <p className="text-sm text-muted-foreground">Loading product...</p>
            ) : product ? (
              <div className="flex items-center gap-4">
                <img
                  src={product.image_url || fallbackImage(product)}
                  alt={product.title}
                  className="h-20 w-20 rounded-lg object-cover"
                />
                <div>
                  <h2 className="font-serif text-lg font-semibold">{product.title}</h2>
                  <p className="text-xs text-muted-foreground">
                    Artisan: {product.seller_name} · {product.seller_location}
                  </p>
                  <p className="mt-1 text-sm font-medium text-primary">
                    Base Price: {formatINR(Number(product.price))} · MOQ: {moq} units
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-destructive">Product not found.</p>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8"
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="companyName" className="flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-muted-foreground" /> Company / Business Name *
              </Label>
              <Input
                id="companyName"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Kala Exports Pvt Ltd"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gstin" className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-muted-foreground" /> GSTIN (Optional)
              </Label>
              <Input
                id="gstin"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="15-character GSTIN"
                maxLength={15}
              />
              <p className="text-[11px] text-muted-foreground">Format: 22AAAAA0000A1Z5</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactName" className="flex items-center gap-1.5">
                <User className="h-4 w-4 text-muted-foreground" /> Contact Person *
              </Label>
              <Input
                id="contactName"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactPhone" className="flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-muted-foreground" /> WhatsApp / Phone *
              </Label>
              <Input
                id="contactPhone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98765 43210"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity" className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-muted-foreground" /> Quantity (Min MOQ: {moq}) *
              </Label>
              <Input
                id="quantity"
                type="number"
                min={moq}
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value, 10) || moq)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="neededBy" className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-muted-foreground" /> Needed By Date *
              </Label>
              <Input
                id="neededBy"
                type="date"
                value={neededBy}
                onChange={(e) => setNeededBy(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="deliveryCity" className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-muted-foreground" /> Delivery City & State *
              </Label>
              <Input
                id="deliveryCity"
                value={deliveryCity}
                onChange={(e) => setDeliveryCity(e.target.value)}
                placeholder="e.g. Mumbai, Maharashtra"
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="notes">Customization Notes / Specifications</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mention packaging requirements, custom branding, or specific finish requests..."
                rows={4}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              className="rounded-full px-6"
              onClick={() => void navigate({ to: "/" })}
            >
              Cancel
            </Button>
            <Button type="submit" className="rounded-full px-8" disabled={mutation.isPending}>
              {mutation.isPending ? "Submitting Quote..." : "Submit Quote Request"}
            </Button>
          </div>
        </form>
      </div>
    </PageShell>
  );
}
