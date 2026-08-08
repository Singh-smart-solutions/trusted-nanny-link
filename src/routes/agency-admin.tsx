import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Inbox,
  Users,
  FolderKanban,
  Sparkles,
  CheckCircle2,
  XCircle,
  Plus,
  Pause,
  Play,
  Trash2,
  BadgeCheck,
  Clock,
  MapPin,
  Phone,
  UserCheck,
  AlertTriangle,
  Star,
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
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  getProviders,
  getRequests,
  updateRequest,
  addProvider,
  setProviderStatus,
  getProviderById,
  availableProvidersFor,
  isProviderFree,
  getClients,
  setClientNote,
  SERVICE_LABELS,
  type Provider,
  type ProviderStatus,
  type ServiceType,
  type ServiceRequest,
  type ClientRecord,
} from "@/lib/agency";

export const Route = createFileRoute("/agency-admin")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Owner dashboard — Yalla Home Services" }],
  }),
  component: AgencyAdmin,
});

type Tab = "requests" | "roster" | "clients";

function AgencyAdmin() {
  const [tab, setTab] = useState<Tab>("requests");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);

  function refresh() {
    setProviders(getProviders());
    setRequests(getRequests());
  }
  useEffect(() => {
    refresh();
  }, []);

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const activeProviders = providers.filter((p) => p.status !== "removed").length;
  const clients = useMemo(() => getClients(requests), [requests]);

  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight text-foreground">
                Owner dashboard
              </p>
              <p className="text-xs text-muted-foreground">Yalla Home Services</p>
            </div>
          </div>
          <Link
            to="/agency"
            className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            View storefront →
          </Link>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 px-2">
          <TabButton
            active={tab === "requests"}
            onClick={() => setTab("requests")}
            icon={<Inbox className="size-4" />}
            label="Requests"
            badge={pendingCount}
          />
          <TabButton
            active={tab === "roster"}
            onClick={() => setTab("roster")}
            icon={<Users className="size-4" />}
            label="Roster"
            badge={activeProviders}
          />
          <TabButton
            active={tab === "clients"}
            onClick={() => setTab("clients")}
            icon={<FolderKanban className="size-4" />}
            label="Clients"
            badge={clients.length}
          />
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === "requests" && (
          <RequestsTab
            requests={requests}
            providers={providers}
            onChange={refresh}
          />
        )}
        {tab === "roster" && (
          <RosterTab providers={providers} onChange={refresh} />
        )}
        {tab === "clients" && (
          <ClientsTab clients={clients} onChange={refresh} />
        )}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors",
        active
          ? "border-primary text-primary"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="rounded-full bg-primary/10 px-1.5 text-xs font-semibold text-primary">
          {badge}
        </span>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Requests tab — tap a request → assign an available provider
// ---------------------------------------------------------------------------

function RequestsTab({
  requests,
  providers,
  onChange,
}: {
  requests: ServiceRequest[];
  providers: Provider[];
  onChange: () => void;
}) {
  const [assignFor, setAssignFor] = useState<ServiceRequest | null>(null);

  const ordered = useMemo(() => {
    const rank: Record<string, number> = {
      pending: 0,
      assigned: 1,
      completed: 2,
      declined: 3,
    };
    return [...requests].sort((a, b) => rank[a.status] - rank[b.status]);
  }, [requests]);

  function decline(r: ServiceRequest) {
    updateRequest(r.id, { status: "declined", assigned_provider_id: null });
    onChange();
    toast("Request declined");
  }

  return (
    <div className="space-y-3">
      {ordered.map((r) => {
        const preferred = getProviderById(r.preferred_provider_id);
        const assigned = getProviderById(r.assigned_provider_id);
        return (
          <div
            key={r.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-foreground">
                    {r.client_name}
                  </h3>
                  <StatusBadge status={r.status} />
                  <Badge variant="secondary" className="capitalize">
                    {SERVICE_LABELS[r.service]}
                  </Badge>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {format(new Date(r.date), "EEE d MMM")} · {r.start_time} ·{" "}
                    {r.duration_hours}h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" />
                    {r.emirate}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="size-3.5" />
                    {r.client_phone}
                  </span>
                </p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {r.reference} · AED {r.total}
                </p>
                {r.notes && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    “{r.notes}”
                  </p>
                )}
                <div className="mt-2 text-sm">
                  {preferred ? (
                    <span className="text-muted-foreground">
                      Client asked for{" "}
                      <span className="font-medium text-foreground">
                        {preferred.name}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">No preference</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                {assigned && (
                  <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                    <UserCheck className="size-4" />
                    {assigned.name}
                  </div>
                )}
                {(r.status === "pending" || r.status === "assigned") && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => setAssignFor(r)}>
                      {r.status === "assigned" ? "Reassign" : "Assign"}
                    </Button>
                    {r.status === "pending" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => decline(r)}
                        className="text-destructive"
                      >
                        <XCircle className="size-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {ordered.length === 0 && (
        <p className="py-16 text-center text-muted-foreground">
          No requests yet.
        </p>
      )}

      <AssignDialog
        request={assignFor}
        providers={providers}
        allRequests={requests}
        onClose={() => setAssignFor(null)}
        onAssigned={() => {
          setAssignFor(null);
          onChange();
        }}
      />
    </div>
  );
}

function AssignDialog({
  request,
  providers,
  allRequests,
  onClose,
  onAssigned,
}: {
  request: ServiceRequest | null;
  providers: Provider[];
  allRequests: ServiceRequest[];
  onClose: () => void;
  onAssigned: () => void;
}) {
  if (!request) return null;

  // Everyone active in the right service; flag whether each is free for the slot.
  const candidates = providers
    .filter((p) => p.service === request.service && p.status === "active")
    .map((p) => ({
      provider: p,
      free: isProviderFree(
        p.id,
        request.date,
        request.start_time,
        request.duration_hours,
        allRequests,
      ),
      preferred: p.id === request.preferred_provider_id,
    }))
    .sort((a, b) => {
      if (a.preferred !== b.preferred) return a.preferred ? -1 : 1;
      if (a.free !== b.free) return a.free ? -1 : 1;
      return b.provider.rating - a.provider.rating;
    });

  function assign(p: Provider) {
    updateRequest(request!.id, {
      status: "assigned",
      assigned_provider_id: p.id,
    });
    toast.success(`Assigned ${p.name} to ${request!.client_name}`);
    onAssigned();
  }

  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign a pro</DialogTitle>
          <DialogDescription>
            {request.client_name} ·{" "}
            {format(new Date(request.date), "EEE d MMM")} · {request.start_time} ·{" "}
            {request.duration_hours}h
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {candidates.map(({ provider, free, preferred }) => (
            <div
              key={provider.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-3",
                preferred ? "border-primary/50 bg-primary/5" : "border-border",
              )}
            >
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
                style={{ background: provider.color }}
              >
                {provider.initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-medium text-foreground">
                    {provider.name}
                  </span>
                  {preferred && (
                    <Badge className="bg-primary/10 text-primary hover:bg-primary/10">
                      Client's pick
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {provider.title} ·{" "}
                  <span className="inline-flex items-center gap-0.5">
                    <Star className="size-3 fill-amber-500 text-amber-500" />
                    {provider.rating.toFixed(1)}
                  </span>
                </p>
                {free ? (
                  <span className="text-xs font-medium text-primary">
                    Available
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                    <AlertTriangle className="size-3" /> Already booked this slot
                  </span>
                )}
              </div>
              <Button
                size="sm"
                variant={free ? "default" : "outline"}
                onClick={() => assign(provider)}
              >
                {free ? "Assign" : "Assign anyway"}
              </Button>
            </div>
          ))}
          {candidates.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No active pros in this category. Add one in the Roster tab.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Roster tab — add / hold / remove providers
// ---------------------------------------------------------------------------

function RosterTab({
  providers,
  onChange,
}: {
  providers: Provider[];
  onChange: () => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const visible = providers.filter((p) => p.status !== "removed");

  function toggleHold(p: Provider) {
    const next: ProviderStatus = p.status === "hold" ? "active" : "hold";
    setProviderStatus(p.id, next);
    onChange();
    toast(next === "hold" ? `${p.name} put on hold` : `${p.name} reactivated`);
  }

  function remove(p: Provider) {
    setProviderStatus(p.id, "removed");
    onChange();
    toast(`${p.name} removed from roster`);
  }

  const byService = (s: ServiceType) => visible.filter((p) => p.service === s);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {visible.length} pros on the roster
        </p>
        <Button onClick={() => setAddOpen(true)} className="gap-1.5">
          <Plus className="size-4" /> Add pro
        </Button>
      </div>

      <div className="space-y-6">
        {(Object.keys(SERVICE_LABELS) as ServiceType[]).map((s) => {
          const list = byService(s);
          if (list.length === 0) return null;
          return (
            <div key={s}>
              <h3 className="mb-2 text-sm font-semibold text-foreground">
                {SERVICE_LABELS[s]}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((p) => (
                  <div
                    key={p.id}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border bg-card p-3",
                      p.status === "hold"
                        ? "border-amber-300 bg-amber-50/50"
                        : "border-border",
                    )}
                  >
                    <span
                      className="grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
                      style={{ background: p.color }}
                    >
                      {p.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-foreground">
                          {p.name}
                        </span>
                        {p.verified && (
                          <BadgeCheck className="size-4 shrink-0 text-primary" />
                        )}
                        {p.status === "hold" && (
                          <Badge
                            variant="secondary"
                            className="text-amber-700"
                          >
                            On hold
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {p.title} · AED {p.rate}/hr
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        title={p.status === "hold" ? "Reactivate" : "Put on hold"}
                        onClick={() => toggleHold(p)}
                      >
                        {p.status === "hold" ? (
                          <Play className="size-4 text-primary" />
                        ) : (
                          <Pause className="size-4 text-amber-600" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Remove"
                        onClick={() => remove(p)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <AddProviderDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={() => {
          setAddOpen(false);
          onChange();
        }}
      />
    </div>
  );
}

const AVATAR_COLORS = [
  "#0f766e", "#9333ea", "#be185d", "#0369a1",
  "#15803d", "#b45309", "#4338ca", "#c2410c",
];

function AddProviderDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [name, setName] = useState("");
  const [service, setService] = useState<ServiceType>("nanny");
  const [title, setTitle] = useState("");
  const [rate, setRate] = useState("55");
  const [experience, setExperience] = useState("5");
  const [languages, setLanguages] = useState("English");
  const [skills, setSkills] = useState("");
  const [bio, setBio] = useState("");

  function reset() {
    setName("");
    setTitle("");
    setRate("55");
    setExperience("5");
    setLanguages("English");
    setSkills("");
    setBio("");
    setService("nanny");
  }

  function save() {
    if (!name.trim() || !title.trim()) {
      toast.error("Add at least a name and a role");
      return;
    }
    const initials = name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    addProvider({
      name: name.trim(),
      service,
      title: title.trim(),
      experienceYears: Number(experience) || 0,
      rating: 5,
      reviews: 0,
      languages: languages
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      skills: skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      verified: true,
      rate: Number(rate) || 0,
      bio: bio.trim() || `${title.trim()} with ${experience} years of experience.`,
      initials,
      color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      status: "active",
    });
    toast.success(`${name.trim()} added to the roster`);
    reset();
    onAdded();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a pro</DialogTitle>
          <DialogDescription>
            New profiles appear on the storefront right away.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1"
                placeholder="Full name"
              />
            </div>
            <div>
              <Label className="text-xs">Service</Label>
              <Select
                value={service}
                onValueChange={(v) => setService(v as ServiceType)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SERVICE_LABELS) as ServiceType[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {SERVICE_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-xs">Role / title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1"
              placeholder="e.g. Night nanny, Deep-clean specialist"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Rate (AED/hr)</Label>
              <Input
                type="number"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Experience (years)</Label>
              <Input
                type="number"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Languages (comma separated)</Label>
            <Input
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
              className="mt-1"
              placeholder="English, Arabic"
            />
          </div>
          <div>
            <Label className="text-xs">Skills (comma separated)</Label>
            <Input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="mt-1"
              placeholder="Newborn care, First aid"
            />
          </div>
          <div>
            <Label className="text-xs">Short bio (optional)</Label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1"
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={save} className="w-full">
            Add to roster
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Clients tab — CRM folder derived from requests, with owner notes
// ---------------------------------------------------------------------------

function ClientsTab({
  clients,
  onChange,
}: {
  clients: ClientRecord[];
  onChange: () => void;
}) {
  const [editFor, setEditFor] = useState<ClientRecord | null>(null);
  const [note, setNote] = useState("");

  function openEdit(c: ClientRecord) {
    setEditFor(c);
    setNote(c.note);
  }
  function saveNote() {
    if (!editFor) return;
    setClientNote(editFor.phone, note);
    setEditFor(null);
    onChange();
    toast.success("Note saved");
  }

  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">
        {clients.length} clients · grouped automatically from every request
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {clients.map((c) => (
          <div
            key={c.phone}
            className="rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-foreground">{c.name}</h3>
                <p className="text-sm text-muted-foreground">{c.phone}</p>
                <p className="text-xs text-muted-foreground">{c.emirate}</p>
              </div>
              <Badge variant="secondary" className="capitalize">
                {c.requestCount} {c.requestCount === 1 ? "booking" : "bookings"}
              </Badge>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">
                Last: {SERVICE_LABELS[c.lastService]}
              </span>
              <span className="font-semibold text-foreground">
                AED {c.totalSpend} total
              </span>
            </div>
            {c.note && (
              <p className="mt-2 rounded-lg bg-secondary/50 p-2 text-sm text-muted-foreground">
                {c.note}
              </p>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 w-full"
              onClick={() => openEdit(c)}
            >
              {c.note ? "Edit note" : "Add note"}
            </Button>
          </div>
        ))}
      </div>

      {clients.length === 0 && (
        <p className="py-16 text-center text-muted-foreground">
          No clients yet — they appear here after their first request.
        </p>
      )}

      <Dialog open={!!editFor} onOpenChange={(o) => !o && setEditFor(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Note · {editFor?.name}</DialogTitle>
            <DialogDescription>
              Private notes — only the owner sees these.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            placeholder="e.g. Prefers Maria, gate code 4471, allergic to cats…"
          />
          <DialogFooter>
            <Button onClick={saveNote} className="w-full">
              Save note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatusBadge({ status }: { status: ServiceRequest["status"] }) {
  const map: Record<
    ServiceRequest["status"],
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    pending: {
      label: "Pending",
      cls: "bg-amber-100 text-amber-800",
      icon: <Clock className="size-3" />,
    },
    assigned: {
      label: "Assigned",
      cls: "bg-primary/10 text-primary",
      icon: <CheckCircle2 className="size-3" />,
    },
    completed: {
      label: "Completed",
      cls: "bg-secondary text-secondary-foreground",
      icon: <CheckCircle2 className="size-3" />,
    },
    declined: {
      label: "Declined",
      cls: "bg-destructive/10 text-destructive",
      icon: <XCircle className="size-3" />,
    },
  };
  const m = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        m.cls,
      )}
    >
      {m.icon}
      {m.label}
    </span>
  );
}
