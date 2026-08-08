import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Sparkles,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  UserCheck,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  getRequests,
  getProviders,
  updateRequest,
  getProviderById,
  isProviderFree,
  alternativeTimesFor,
  availableProvidersFor,
  SERVICE_LABELS,
  type ServiceRequest,
  type Provider,
} from "@/lib/agency";

export const Route = createFileRoute("/agency-portal")({
  ssr: false,
  head: () => ({
    meta: [{ title: "My requests — Yalla Home Services" }],
  }),
  component: AgencyPortal,
});

function AgencyPortal() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);

  function refresh() {
    setRequests(getRequests());
    setProviders(getProviders());
  }
  useEffect(() => {
    refresh();
  }, []);

  // On the demo we show the current visitor's own requests. The seeded first
  // request is also flagged `mine` so the portal never looks empty.
  const mine = useMemo(
    () => requests.filter((r) => r.mine || r.id === "req-seed-1"),
    [requests],
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/agency" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            <span className="font-serif text-lg font-semibold text-foreground">
              Yalla Home Services
            </span>
          </Link>
          <Link
            to="/agency"
            className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            Book another →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-serif text-2xl font-semibold text-foreground">
          My requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your bookings and swap your pick if it becomes unavailable.
        </p>

        <div className="mt-6 space-y-4">
          {mine.map((r) => (
            <PortalCard
              key={r.id}
              request={r}
              allRequests={requests}
              onChange={refresh}
            />
          ))}
          {mine.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border py-16 text-center">
              <p className="text-muted-foreground">No requests yet.</p>
              <Button asChild className="mt-4">
                <Link to="/agency">Browse pros</Link>
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function PortalCard({
  request,
  allRequests,
  onChange,
}: {
  request: ServiceRequest;
  allRequests: ServiceRequest[];
  onChange: () => void;
}) {
  const preferred = getProviderById(request.preferred_provider_id);
  const assigned = getProviderById(request.assigned_provider_id);

  // While still pending, is the client's preferred pro free for this slot?
  const pendingConflict =
    request.status === "pending" &&
    preferred &&
    !isProviderFree(
      preferred.id,
      request.date,
      request.start_time,
      request.duration_hours,
      allRequests,
      request.id,
    );

  const altTimes = useMemo(
    () =>
      pendingConflict && preferred
        ? alternativeTimesFor(
            preferred.id,
            request.date,
            request.duration_hours,
            allRequests,
          ).slice(0, 6)
        : [],
    [pendingConflict, preferred, request, allRequests],
  );

  const altProviders = useMemo(
    () =>
      pendingConflict
        ? availableProvidersFor(
            request.service,
            request.date,
            request.start_time,
            request.duration_hours,
            allRequests,
          )
            .filter((p) => p.id !== request.preferred_provider_id)
            .slice(0, 3)
        : [],
    [pendingConflict, request, allRequests],
  );

  function retime(t: string) {
    updateRequest(request.id, { start_time: t });
    onChange();
    toast.success(`Updated to ${t} — the team will confirm.`);
  }
  function switchPro(p: Provider) {
    updateRequest(request.id, { preferred_provider_id: p.id });
    onChange();
    toast.success(`Switched to ${p.name} — the team will confirm.`);
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="capitalize">
              {SERVICE_LABELS[request.service]}
            </Badge>
            <PortalStatus request={request} />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {format(new Date(request.date), "EEE d MMM")} ·{" "}
              {request.start_time} · {request.duration_hours}h
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" />
              {request.emirate}
            </span>
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {request.reference} · AED {request.total}
          </p>
        </div>
        {(assigned || preferred) && (
          <div className="text-right">
            <span
              className="ml-auto grid size-11 place-items-center rounded-full text-sm font-semibold text-white"
              style={{ background: (assigned ?? preferred)!.color }}
            >
              {(assigned ?? preferred)!.initials}
            </span>
          </div>
        )}
      </div>

      {/* Assigned → confirmed pro */}
      {assigned && request.status === "assigned" && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary">
          <UserCheck className="size-4" />
          <span>
            Confirmed — <span className="font-semibold">{assigned.name}</span> is
            assigned to you.
          </span>
        </div>
      )}

      {/* Pending, pick still free */}
      {request.status === "pending" && !pendingConflict && preferred && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
          <Clock className="size-4" />
          <span>
            Waiting for the team to confirm{" "}
            <span className="font-medium text-foreground">{preferred.name}</span>
            .
          </span>
        </div>
      )}

      {/* Pending + preferred now unavailable → alternatives (privacy-safe) */}
      {pendingConflict && preferred && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-800">
            <AlertTriangle className="size-4" />
            {preferred.name} is unavailable at this time
          </p>
          <p className="mt-1 text-xs text-amber-700">
            That slot has just been taken. Pick another time, switch to an
            available pro, or leave it and the team will suggest an option.
          </p>

          {altTimes.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-amber-800">
                <CalendarClock className="mr-1 inline size-3.5" />
                Other times {preferred.name} is free:
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {altTimes.map((t) => (
                  <button
                    key={t}
                    onClick={() => retime(t)}
                    className="rounded-full border border-amber-400 bg-white px-3 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {altProviders.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-amber-800">
                Or another available pro:
              </p>
              <div className="mt-1.5 space-y-1.5">
                {altProviders.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => switchPro(p)}
                    className="flex w-full items-center gap-2 rounded-lg border border-amber-200 bg-white p-2 text-left transition-colors hover:bg-amber-100"
                  >
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold text-white"
                      style={{ background: p.color }}
                    >
                      {p.initials}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {p.name}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {p.title} · AED {p.rate}/hr
                      </span>
                    </span>
                    <ArrowRight className="size-4 text-amber-600" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {request.status === "declined" && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          <XCircle className="size-4" />
          <span>This request was declined. Please try another time or pro.</span>
        </div>
      )}

      {request.status === "completed" && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
          <CheckCircle2 className="size-4" />
          <span>Completed{assigned ? ` by ${assigned.name}` : ""}. Thank you!</span>
        </div>
      )}
    </div>
  );
}

function PortalStatus({ request }: { request: ServiceRequest }) {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: "Pending confirmation", cls: "bg-amber-100 text-amber-800" },
    assigned: { label: "Confirmed", cls: "bg-primary/10 text-primary" },
    completed: { label: "Completed", cls: "bg-secondary text-secondary-foreground" },
    declined: { label: "Declined", cls: "bg-destructive/10 text-destructive" },
  };
  const m = map[request.status];
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium",
        m.cls,
      )}
    >
      {m.label}
    </span>
  );
}
