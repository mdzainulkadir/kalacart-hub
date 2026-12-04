import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Calendar, CheckCircle2, Clock, MapPin, Package, Phone, User, FileText, MessageCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatINR, WHATSAPP_SANDBOX_NUMBER } from "@/lib/kalacart";
import { acceptRfq, getRfqByCode } from "@/lib/kalacart.functions";

export const Route = createFileRoute("/rfq/$code")({
  head: () => ({
    meta: [
      { title: "Quote Status | KalaCart B2B" },
      { name: "description", content: "View your bulk request for quote (RFQ) status and Artisan quotation." },
    ],
  }),
  component: RfqStatusPage,
});

function RfqStatusPage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const getRfq = useServerFn(getRfqByCode);
  const acceptQuote = useServerFn(acceptRfq);

  const { data: rfq, isLoading, isError, refetch } = useQuery({
    queryKey: ["rfq", code],
    queryFn: async () => await getRfq({ data: { code: code.toUpperCase() } }),
  });

  const acceptMutation = useMutation({
    mutationFn: async () => await acceptQuote({ data: { code: code.toUpperCase() } }),
    onSuccess: (res) => {
      if (res.alreadyAccepted) {
        toast.info("This quote has already been accepted and order placed.");
      } else {
        toast.success("Bulk order placed successfully! The artisan has been notified.");
      }
      void queryClient.invalidateQueries({ queryKey: ["rfq", code] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to accept quote.");
    },
  });

  if (isLoading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-16 space-y-6">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </PageShell>
    );
  }

  if (isError || !rfq) {
    return (
      <PageShell>
        <div className="mx-auto max-w-lg px-4 py-24 text-center">
          <h1 className="font-serif text-2xl font-bold">Quote Request Not Found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We couldn't find a quote request with reference code <span className="font-mono font-bold">{code}</span>. Please check the code and try again.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button onClick={() => void refetch()} variant="outline" className="rounded-full px-6">
              Try again
            </Button>
            <Button onClick={() => void navigate({ to: "/" })} className="rounded-full px-6">
              Go home
            </Button>
          </div>
        </div>
      </PageShell>
    );
  }

  const product = rfq.products;
  const isQuoted = rfq.status === "quoted";
  const isAccepted = rfq.status === "accepted";
  const quotedPrice = rfq.quoted_price ? Number(rfq.quoted_price) : 0;
  const totalPrice = quotedPrice * rfq.quantity;
  const whatsappQuoteUrl = `https://wa.me/${WHATSAPP_SANDBOX_NUMBER}?text=${encodeURIComponent(`QUOTE ${rfq.short_code}`)}`;

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-primary/10 px-3 py-1 font-mono text-xs font-bold text-primary">
                REF: {rfq.short_code}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isAccepted
                    ? "bg-emerald-500/10 text-emerald-600"
                    : isQuoted
                    ? "bg-primary/10 text-primary"
                    : "bg-amber-500/10 text-amber-600"
                }`}
              >
                {isAccepted ? "Accepted & Ordered" : isQuoted ? "Quoted by Artisan" : "Pending Artisan Quote"}
              </span>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-bold">Quote Request Status</h1>
          </div>

          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link to="/dashboard">View Seller Inbox</Link>
          </Button>
        </div>

        {/* Quoted Pricing Box (if quoted or accepted) */}
        {(isQuoted || isAccepted) && rfq.quoted_price && (
          <div className="mb-8 rounded-xl border border-primary/30 bg-primary/5 p-6 shadow-[var(--shadow-soft)]">
            <h2 className="font-serif text-lg font-bold text-primary flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" /> Artisan Quotation Received
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Quoted Unit Price</p>
                <p className="font-serif text-2xl font-bold text-foreground">{formatINR(quotedPrice)} /unit</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Total Quantity</p>
                <p className="font-serif text-2xl font-bold text-foreground">{rfq.quantity} units</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Total Amount</p>
                <p className="font-serif text-2xl font-bold text-primary">{formatINR(totalPrice)}</p>
              </div>
            </div>

            {rfq.quoted_at && (
              <p className="mt-4 text-xs text-muted-foreground">
                Quoted on: {new Date(rfq.quoted_at).toLocaleString("en-IN")}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-4">
              {isAccepted ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-white">
                  <CheckCircle2 className="h-4 w-4" /> Bulk Order Placed Successfully
                </div>
              ) : (
                <Button
                  onClick={() => acceptMutation.mutate()}
                  disabled={acceptMutation.isPending}
                  size="lg"
                  className="rounded-full px-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {acceptMutation.isPending ? "Processing..." : `Accept & Place Bulk Order (${formatINR(totalPrice)})`}
                </Button>
              )}

              <Button asChild variant="outline" size="lg" className="rounded-full">
                <a href={whatsappQuoteUrl} target="_blank" rel="noreferrer">
                  <MessageCircle className="mr-2 h-4 w-4 text-emerald-600" /> Chat with Artisan
                </a>
              </Button>
            </div>
          </div>
        )}

        {/* Pending Box */}
        {!isQuoted && !isAccepted && (
          <div className="mb-8 rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
            <h2 className="font-serif text-lg font-bold text-amber-700 flex items-center gap-2">
              <Clock className="h-5 w-5" /> Waiting for Artisan Review
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your quote request has been sent to the artisan via WhatsApp. Once they review your specifications and reply with a quote, you'll be able to accept and place your bulk order right here.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild variant="outline" size="sm" className="rounded-full">
                <a href={whatsappQuoteUrl} target="_blank" rel="noreferrer">
                  <MessageCircle className="mr-2 h-4 w-4 text-emerald-600" /> Send Quote Inquiry via WhatsApp
                </a>
              </Button>
            </div>
          </div>
        )}

        {/* Details card */}
        <div className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
          <h2 className="font-serif text-xl font-bold border-b border-border pb-4">Request & Product Details</h2>

          {product && (
            <div className="flex items-center gap-4 pb-6 border-b border-border">
              <img
                src={product.image_url || fallbackImage(product)}
                alt={product.title}
                className="h-16 w-16 rounded-lg object-cover"
              />
              <div>
                <h3 className="font-serif text-base font-semibold">{product.title}</h3>
                <p className="text-xs text-muted-foreground">
                  Artisan: {product.seller_name} ({product.seller_location})
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Company Name</p>
              <p className="font-medium text-foreground mt-0.5">{rfq.company_name}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">GSTIN</p>
              <p className="font-medium text-foreground mt-0.5">{rfq.gstin || "Not provided"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Contact Person</p>
              <p className="font-medium text-foreground mt-0.5">{rfq.contact_name}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Phone Number</p>
              <p className="font-medium text-foreground mt-0.5">{rfq.contact_phone}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Quantity Requested</p>
              <p className="font-medium text-foreground mt-0.5">{rfq.quantity} units</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Needed By Date</p>
              <p className="font-medium text-foreground mt-0.5">{rfq.needed_by}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Delivery City</p>
              <p className="font-medium text-foreground mt-0.5">{rfq.delivery_city}</p>
            </div>
            {rfq.notes && (
              <div className="sm:col-span-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Customization Notes</p>
                <p className="font-medium text-foreground mt-0.5 whitespace-pre-wrap">{rfq.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
