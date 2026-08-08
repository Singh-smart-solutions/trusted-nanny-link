import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { format, addDays } from "date-fns";
import {
  ShieldCheck,
  Star,
  Clock,
  MapPin,
  CheckCircle2,
  CalendarDays,
  ArrowRight,
  Sparkles,
  Baby,
  Wrench,
  Home,
  Languages,
  BadgeCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  getProviders,
  getRequests,
  addRequest,
  isProviderFree,
  availableProvidersFor,
  alternativeTimesFor,
  makeReference,
  SERVICE_LABELS,
  SERVICE_TAGLINE,
  type Provider,
  type ServiceType,
  type ServiceRequest,
} from "@/lib/agency";

export const Route = createFileRoute("/agency")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Browse & book a pro — Yalla Home Services" },
      {
        name: "description",
        content:
          "Browse verified nannies, cleaners and maintenance pros. Pick your favourite, choose a time, and request — the team confirms your booking.",
      },
    ],
  }),
  component: AgencyBrowse,
});

const EMIRATES = [
  "Dubai",
  "Abu Dhabi",
  "Sharjah",
  "Ajman",
  "Ras Al Khaimah",
  "Fujairah",
  "Umm Al Quwain",
];

const TIME_SLOTS = [
  "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
  "19:00", "20:00", "21:00", "22:00",
];

const DURATIONS = [2, 3, 4, 5, 6, 8, 10];

const SERVICE_ICON: Record<ServiceType, typeof Baby> = {
  nanny: Baby,
  cleaning: Home,
  maintenance: Wrench,
};

function AgencyBrowse() {
  const [service, setService] = useState<ServiceType>("nanny");
  const [date, setDate] = useState(format(addDays(new Date(), 1), "yyyy-MM-dd"));
  const [startTime, setStartTime] = useState("09:00");
  const [duration, setDuration] = useState(4);
  const [emirate, setEmirate] = useState("Dubai");

  const [providers, setProviders] = useState<Provider[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);

  // The provider the client tapped "Request" on → opens the contact dialog.
  const [chosen, setChosen] = useState<Provider | null>(null);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+971 ");
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    setProviders(getProviders());
    setRequests(getRequests());
  }, []);

  const roster = useMemo(
    () => providers.filter((p) => p.service === service && p.status !== "removed"),
    [providers, service],
  );

  const total = chosen ? Math.round(chosen.rate * duration * 1.05) : 0;

  function submit() {
    if (!chosen) return;
    if (!name.trim() || phone.trim().length < 8) {
      toast.error("Please add your name and phone number");
      return;
    }
    if (!address.trim()) {
      toast.error("Please add your address");
      return;
    }
    const free = isProviderFree(chosen.id, date, startTime, duration, requests);
    const ref = makeReference();
    const req: ServiceRequest = {
      id: `req-${Date.now().toString(36)}`,
      reference: ref,
      client_name: name.trim(),
      client_phone: phone.trim(),
      emirate,
      address: address.trim(),
      notes: notes.trim() || null,
      service,
      preferred_provider_id: chosen.id,
      date,
      start_time: startTime,
      duration_hours: duration,
      status: "pending",
      assigned_provider_id: null,
      total: Math.round(chosen.rate * duration * 1.05),
      created_at: new Date().toISOString(),
      mine: true,
    };
    const next = addRequest(req);
    setRequests(next);
    setSubmittedRef(ref);
    // note: even if the preferred pro is busy, the client can still request —
    // the owner will either confirm an alternative or offer another pro.
    if (!free) {
      toast("Requested — your pick looks busy, the team will confirm an option.");
    } else {
      toast.success("Request sent! The team will confirm shortly.");
    }
  }

  function resetDialog() {
    setChosen(null);
    setSubmittedRef(null);
    setAddress("");
    setNotes("");
  }

  const ServiceIcon = SERVICE_ICON[service];

  return (
    <div className="min-h-screen bg-background">
      <AgencyHeader />

      {/* Hero / controls */}
      <section className="border-b border-border bg-gradient-to-b from-secondary/60 to-background">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <Badge className="mb-4 gap-1 bg-primary/10 text-primary hover:bg-primary/10">
            <ShieldCheck className="size-3.5" /> Verified & insured professionals
          </Badge>
          <h1 className="font-serif text-3xl font-semibold text-foreground sm:text-5xl">
            Choose your pro. We handle the rest.
          </h1>
          <p className="mt-3 max-w-xl text-muted-foreground">
            Browse real profiles, pick the person you like, choose a time and
            send a request. Our team confirms and assigns them to you.
          </p>

          {/* Service switch */}
          <div className="mt-8 flex flex-wrap gap-2">
            {(Object.keys(SERVICE_LABELS) as ServiceType[]).map((s) => {
              const Icon = SERVICE_ICON[s];
              return (
                <button
                  key={s}
                  onClick={() => setService(s)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                    service === s
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary/40",
                  )}
                >
                  <Icon className="size-4" />
                  {SERVICE_LABELS[s]}
                </button>
              );
            })}
          </div>

          {/* Slot picker */}
          <div className="mt-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-4">
            <div>
              <Label className="text-xs text-muted-foreground">Date</Label>
              <div className="relative mt-1">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="date"
                  value={date}
                  min={format(new Date(), "yyyy-MM-dd")}
                  onChange={(e) => setDate(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Start time</Label>
              <Select value={startTime} onValueChange={setStartTime}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_SLOTS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Hours</Label>
              <Select
                value={String(duration)}
                onValueChange={(v) => setDuration(Number(v))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      {d} hours
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Emirate</Label>
              <Select value={emirate} onValueChange={setEmirate}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EMIRATES.map((e) => (
                    <SelectItem key={e} value={e}>
                      {e}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Roster */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex items-center gap-2">
          <ServiceIcon className="size-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">
            {SERVICE_LABELS[service]}
          </h2>
          <span className="text-sm text-muted-foreground">
            · {SERVICE_TAGLINE[service]}
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {roster.map((p) => {
            const onHold = p.status === "hold";
            const free =
              !onHold &&
              isProviderFree(p.id, date, startTime, duration, requests);
            return (
              <ProviderCard
                key={p.id}
                provider={p}
                free={free}
                onHold={onHold}
                onChoose={() => setChosen(p)}
              />
            );
          })}
        </div>

        {roster.length === 0 && (
          <p className="py-10 text-center text-muted-foreground">
            No profiles in this category yet.
          </p>
        )}
      </section>

      {/* Request / availability dialog */}
      <Dialog
        open={!!chosen}
        onOpenChange={(o) => {
          if (!o) resetDialog();
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          {chosen && !submittedRef && (
            <RequestForm
              provider={chosen}
              date={date}
              startTime={startTime}
              duration={duration}
              requests={requests}
              service={service}
              total={total}
              name={name}
              phone={phone}
              address={address}
              notes={notes}
              onName={setName}
              onPhone={setPhone}
              onAddress={setAddress}
              onNotes={setNotes}
              onPickTime={setStartTime}
              onPickProvider={(p) => setChosen(p)}
              onSubmit={submit}
            />
          )}
          {chosen && submittedRef && (
            <SuccessPanel
              reference={submittedRef}
              provider={chosen}
              onClose={resetDialog}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------------------

function AgencyHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/agency" className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </span>
          <span className="font-serif text-lg font-semibold text-foreground">
            Yalla Home Services
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            to="/agency-portal"
            className="rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            My requests
          </Link>
          <Link
            to="/agency-admin"
            className="rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            Owner
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-amber-500">
      <Star className="size-3.5 fill-amber-500" />
      <span className="text-xs font-semibold text-foreground">
        {rating.toFixed(1)}
      </span>
    </span>
  );
}

function Avatar({ provider, size = 56 }: { provider: Provider; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full font-semibold text-white"
      style={{ background: provider.color, width: size, height: size, fontSize: size / 2.6 }}
    >
      {provider.initials}
    </span>
  );
}

function ProviderCard({
  provider,
  free,
  onHold,
  onChoose,
}: {
  provider: Provider;
  free: boolean;
  onHold: boolean;
  onChoose: () => void;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3">
        <Avatar provider={provider} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-semibold text-foreground">
              {provider.name}
            </h3>
            {provider.verified && (
              <BadgeCheck className="size-4 shrink-0 text-primary" />
            )}
          </div>
          <p className="text-sm text-muted-foreground">{provider.title}</p>
          <div className="mt-1 flex items-center gap-3">
            <Stars rating={provider.rating} />
            <span className="text-xs text-muted-foreground">
              {provider.reviews} reviews
            </span>
          </div>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
        {provider.bio}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {provider.skills.slice(0, 3).map((s) => (
          <Badge
            key={s}
            variant="secondary"
            className="bg-secondary text-secondary-foreground"
          >
            {s}
          </Badge>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Languages className="size-3.5" />
        {provider.languages.join(", ")}
      </div>
      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" />
        {provider.experienceYears} years experience
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <div>
          <span className="text-lg font-semibold text-foreground">
            AED {provider.rate}
          </span>
          <span className="text-sm text-muted-foreground">/hr</span>
        </div>
        {onHold ? (
          <Badge variant="secondary" className="text-muted-foreground">
            Not taking bookings
          </Badge>
        ) : free ? (
          <Button size="sm" onClick={onChoose} className="gap-1">
            Request <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={onChoose}
            className="gap-1 border-amber-400 text-amber-700 hover:bg-amber-50"
          >
            Unavailable · options
          </Button>
        )}
      </div>

      {!onHold && (
        <div className="mt-2 text-center text-xs">
          {free ? (
            <span className="inline-flex items-center gap-1 text-primary">
              <CheckCircle2 className="size-3.5" /> Available for your time
            </span>
          ) : (
            <span className="text-amber-700">
              Unavailable at this time — tap for alternatives
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function RequestForm({
  provider,
  date,
  startTime,
  duration,
  requests,
  service,
  total,
  name,
  phone,
  address,
  notes,
  onName,
  onPhone,
  onAddress,
  onNotes,
  onPickTime,
  onPickProvider,
  onSubmit,
}: {
  provider: Provider;
  date: string;
  startTime: string;
  duration: number;
  requests: ServiceRequest[];
  service: ServiceType;
  total: number;
  name: string;
  phone: string;
  address: string;
  notes: string;
  onName: (v: string) => void;
  onPhone: (v: string) => void;
  onAddress: (v: string) => void;
  onNotes: (v: string) => void;
  onPickTime: (v: string) => void;
  onPickProvider: (p: Provider) => void;
  onSubmit: () => void;
}) {
  const free = isProviderFree(provider.id, date, startTime, duration, requests);

  // Alternatives when the chosen pro is busy — privacy-safe: we never reveal
  // who else booked them, only that the slot is taken + what else is open.
  const altTimes = useMemo(
    () =>
      free
        ? []
        : alternativeTimesFor(provider.id, date, duration, requests).slice(0, 6),
    [free, provider.id, date, duration, requests],
  );
  const altProviders = useMemo(
    () =>
      free
        ? []
        : availableProvidersFor(service, date, startTime, duration, requests)
            .filter((p) => p.id !== provider.id)
            .slice(0, 3),
    [free, service, date, startTime, duration, requests, provider.id],
  );

  return (
    <div>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-3">
          <Avatar provider={provider} size={44} />
          <span>
            {provider.name}
            <span className="block text-sm font-normal text-muted-foreground">
              {provider.title}
            </span>
          </span>
        </DialogTitle>
        <DialogDescription>
          {format(new Date(date), "EEE d MMM")} · {startTime} · {duration} hours
        </DialogDescription>
      </DialogHeader>

      {!free && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-800">
            <Clock className="size-4" /> Unavailable at this time
          </p>
          <p className="mt-1 text-xs text-amber-700">
            {provider.name} is already booked for this slot. Pick another time
            below, choose another pro, or send the request anyway and the team
            will confirm the best option.
          </p>

          {altTimes.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-amber-800">
                Other times {provider.name} is free that day:
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {altTimes.map((t) => (
                  <button
                    key={t}
                    onClick={() => onPickTime(t)}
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
                    onClick={() => onPickProvider(p)}
                    className="flex w-full items-center gap-2 rounded-lg border border-amber-200 bg-white p-2 text-left transition-colors hover:bg-amber-100"
                  >
                    <Avatar provider={p} size={32} />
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

      <div className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Your name</Label>
            <Input
              value={name}
              onChange={(e) => onName(e.target.value)}
              placeholder="Full name"
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Phone</Label>
            <Input
              value={phone}
              onChange={(e) => onPhone(e.target.value)}
              placeholder="+971 5x xxx xxxx"
              className="mt-1"
            />
          </div>
        </div>
        <div>
          <Label className="text-xs">Address</Label>
          <Input
            value={address}
            onChange={(e) => onAddress(e.target.value)}
            placeholder="Villa / apartment, area"
            className="mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">Notes (optional)</Label>
          <Textarea
            value={notes}
            onChange={(e) => onNotes(e.target.value)}
            placeholder="Anything the pro should know"
            className="mt-1"
            rows={2}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-secondary/60 p-3">
        <span className="text-sm text-muted-foreground">
          Estimated total (incl. 5% VAT)
        </span>
        <span className="text-lg font-semibold text-foreground">
          AED {total}
        </span>
      </div>

      <Button onClick={onSubmit} className="mt-4 w-full gap-2" size="lg">
        {free ? "Send request" : "Request anyway"}
        <ArrowRight className="size-4" />
      </Button>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        No payment now — the team confirms availability first.
      </p>
    </div>
  );
}

function SuccessPanel({
  reference,
  provider,
  onClose,
}: {
  reference: string;
  provider: Provider;
  onClose: () => void;
}) {
  return (
    <div className="py-4 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-primary/10">
        <CheckCircle2 className="size-8 text-primary" />
      </div>
      <h3 className="mt-4 font-serif text-2xl font-semibold text-foreground">
        Request received
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        You asked for <span className="font-medium">{provider.name}</span>. Our
        team will confirm and assign your pro shortly.
      </p>
      <div className="mt-4 rounded-xl border border-dashed border-border bg-secondary/40 p-3">
        <p className="text-xs text-muted-foreground">Your reference</p>
        <p className="font-mono text-lg font-semibold text-foreground">
          {reference}
        </p>
      </div>
      <div className="mt-5 flex gap-2">
        <Button asChild variant="outline" className="flex-1">
          <Link to="/agency-portal">Track my request</Link>
        </Button>
        <Button onClick={onClose} className="flex-1">
          Done
        </Button>
      </div>
    </div>
  );
}
