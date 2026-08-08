// Client-side demo store for the "agency" clone of the booking app.
//
// This powers a richer flow than the original single-nanny booking page:
//  - A roster of named providers with profiles (nannies, cleaners, maintenance).
//  - Clients browse profiles and REQUEST a preferred provider + date/time.
//  - The owner (admin) reviews requests and taps a name to ASSIGN a provider.
//  - Providers can't be double-booked: once assigned to an overlapping slot they
//    show as unavailable, and the client portal offers alternatives.
//  - Admin can add / hold (pause) / remove providers from the roster.
//
// Everything lives in localStorage so the whole demo works with no backend.
// The original app (bookings) is untouched — this uses its own storage keys.

export type ServiceType = "nanny" | "cleaning" | "maintenance";

export type ProviderStatus = "active" | "hold" | "removed";

export type RequestStatus = "pending" | "assigned" | "declined" | "completed";

export type Provider = {
  id: string;
  name: string;
  service: ServiceType;
  title: string; // e.g. "Night nanny", "Deep-clean specialist"
  experienceYears: number;
  rating: number; // 0–5
  reviews: number;
  languages: string[];
  skills: string[];
  verified: boolean;
  rate: number; // AED / hour
  bio: string;
  initials: string;
  color: string; // avatar background (tailwind-friendly hex)
  status: ProviderStatus;
};

export type ServiceRequest = {
  id: string;
  reference: string;
  client_name: string;
  client_phone: string;
  emirate: string;
  address: string;
  notes: string | null;
  service: ServiceType;
  // The provider the client asked for. null = "no preference / any available".
  preferred_provider_id: string | null;
  date: string; // yyyy-MM-dd
  start_time: string; // HH:mm
  duration_hours: number;
  status: RequestStatus;
  // Set by the owner when they assign someone. null until assigned.
  assigned_provider_id: string | null;
  total: number;
  created_at: string;
  // True for requests made by the current visitor (shown on the client portal).
  mine?: boolean;
};

export const SERVICE_LABELS: Record<ServiceType, string> = {
  nanny: "Nanny & childcare",
  cleaning: "Home cleaning",
  maintenance: "Maintenance & repairs",
};

export const SERVICE_TAGLINE: Record<ServiceType, string> = {
  nanny: "Vetted, insured nannies by the hour",
  cleaning: "Trained cleaners for homes & move-outs",
  maintenance: "AC, plumbing, electrical & handyman",
};

const PROVIDERS_KEY = "agency_providers_v1";
const REQUESTS_KEY = "agency_requests_v1";
const CLIENT_NOTES_KEY = "agency_client_notes_v1";

function ymd(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function isoAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

function seedProviders(): Provider[] {
  return [
    // Nannies
    {
      id: "np-maria",
      name: "Maria Santos",
      service: "nanny",
      title: "Senior day & night nanny",
      experienceYears: 9,
      rating: 4.9,
      reviews: 128,
      languages: ["English", "Tagalog", "Arabic (basic)"],
      skills: ["Newborn care", "First aid", "Meal prep", "Homework help"],
      verified: true,
      rate: 60,
      bio: "Warm, punctual and endlessly patient. Nine years with families across Dubai, specialising in newborns and toddlers.",
      initials: "MS",
      color: "#0f766e",
      status: "active",
    },
    {
      id: "np-grace",
      name: "Grace Adeyemi",
      service: "nanny",
      title: "Early-years specialist",
      experienceYears: 6,
      rating: 4.8,
      reviews: 74,
      languages: ["English", "French"],
      skills: ["Montessori play", "Multiple children", "Swimming supervision"],
      verified: true,
      rate: 55,
      bio: "Great with energetic groups and playdates. Certified in early-years education and paediatric first aid.",
      initials: "GA",
      color: "#9333ea",
      status: "active",
    },
    {
      id: "np-lena",
      name: "Lena Ivanova",
      service: "nanny",
      title: "Night nanny & newborn care",
      experienceYears: 11,
      rating: 5.0,
      reviews: 96,
      languages: ["English", "Russian"],
      skills: ["Overnight care", "Twins", "Sleep routines"],
      verified: true,
      rate: 65,
      bio: "Calm overnight specialist trusted by new parents for sleep routines and twins.",
      initials: "LI",
      color: "#be185d",
      status: "active",
    },
    // Cleaning
    {
      id: "cp-rosa",
      name: "Rosa Mendez",
      service: "cleaning",
      title: "Deep-clean specialist",
      experienceYears: 7,
      rating: 4.9,
      reviews: 210,
      languages: ["English", "Spanish"],
      skills: ["Deep cleaning", "Move-in / move-out", "Eco products"],
      verified: true,
      rate: 45,
      bio: "Meticulous deep-clean specialist. Brings her own eco-friendly supplies and leaves homes spotless.",
      initials: "RM",
      color: "#0369a1",
      status: "active",
    },
    {
      id: "cp-john",
      name: "John Okafor",
      service: "cleaning",
      title: "Team lead · homes & offices",
      experienceYears: 5,
      rating: 4.7,
      reviews: 143,
      languages: ["English"],
      skills: ["Office cleaning", "Post-renovation", "Carpet & upholstery"],
      verified: true,
      rate: 42,
      bio: "Fast and thorough, leads a two-person crew for larger villas and offices.",
      initials: "JO",
      color: "#15803d",
      status: "active",
    },
    // Maintenance
    {
      id: "mp-ahmed",
      name: "Ahmed Khalil",
      service: "maintenance",
      title: "AC & plumbing technician",
      experienceYears: 12,
      rating: 4.9,
      reviews: 187,
      languages: ["English", "Arabic", "Hindi"],
      skills: ["AC service", "Plumbing", "Water heaters", "Leak repair"],
      verified: true,
      rate: 70,
      bio: "Licensed technician for AC servicing, plumbing and general repairs. Same-day fixes.",
      initials: "AK",
      color: "#b45309",
      status: "active",
    },
    {
      id: "mp-raj",
      name: "Raj Patel",
      service: "maintenance",
      title: "Electrician & handyman",
      experienceYears: 8,
      rating: 4.8,
      reviews: 112,
      languages: ["English", "Hindi", "Gujarati"],
      skills: ["Electrical", "Lighting", "Furniture assembly", "Painting"],
      verified: true,
      rate: 65,
      bio: "Reliable all-round handyman — electrical, mounting, assembly and touch-up painting.",
      initials: "RP",
      color: "#4338ca",
      status: "hold", // demo: shows the "on hold / paused" state in admin
    },
  ];
}

function seedRequests(): ServiceRequest[] {
  return [
    // Already assigned → creates a real booking conflict for Maria tomorrow 09:00–13:00,
    // so the client portal can demonstrate "unavailable + alternatives".
    {
      id: "req-seed-1",
      reference: "AG-8F3KQ2",
      client_name: "Aisha Rahman",
      client_phone: "+971 50 418 7723",
      emirate: "Dubai",
      address: "Villa 12, Street 4, Jumeirah 1",
      notes: "Two toddlers, halal-only snacks.",
      service: "nanny",
      preferred_provider_id: "np-maria",
      date: ymd(1),
      start_time: "09:00",
      duration_hours: 4,
      status: "assigned",
      assigned_provider_id: "np-maria",
      total: 252,
      created_at: isoAgo(140),
    },
    // Pending — waiting for the owner to assign someone.
    {
      id: "req-seed-2",
      reference: "AG-2R7CPL",
      client_name: "Mariam Al Suwaidi",
      client_phone: "+971 55 902 3341",
      emirate: "Abu Dhabi",
      address: "Apt 1104, Al Reem Island",
      notes: "Prefers an experienced night nanny.",
      service: "nanny",
      preferred_provider_id: "np-lena",
      date: ymd(3),
      start_time: "20:00",
      duration_hours: 8,
      status: "pending",
      assigned_provider_id: null,
      total: 546,
      created_at: isoAgo(85),
    },
    {
      id: "req-seed-3",
      reference: "AG-9WQ1ZT",
      client_name: "Sara Khan",
      client_phone: "+971 52 771 8890",
      emirate: "Sharjah",
      address: "Villa 8, Al Majaz 2",
      notes: "Move-out deep clean, 2-bed apartment.",
      service: "cleaning",
      preferred_provider_id: "cp-rosa",
      date: ymd(2),
      start_time: "10:00",
      duration_hours: 5,
      status: "pending",
      assigned_provider_id: null,
      total: 236,
      created_at: isoAgo(50),
    },
    {
      id: "req-seed-4",
      reference: "AG-5HD6MN",
      client_name: "Layla Hassan",
      client_phone: "+971 56 330 1245",
      emirate: "Dubai",
      address: "Townhouse 22, Arabian Ranches 2",
      notes: "AC not cooling in two bedrooms.",
      service: "maintenance",
      preferred_provider_id: "mp-ahmed",
      date: ymd(-1),
      start_time: "14:00",
      duration_hours: 3,
      status: "completed",
      assigned_provider_id: "mp-ahmed",
      total: 221,
      created_at: isoAgo(3200),
    },
  ];
}

// ---------------------------------------------------------------------------
// Providers
// ---------------------------------------------------------------------------

export function getProviders(): Provider[] {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return seedProviders();
  }
  const raw = localStorage.getItem(PROVIDERS_KEY);
  if (!raw) {
    const s = seedProviders();
    localStorage.setItem(PROVIDERS_KEY, JSON.stringify(s));
    return s;
  }
  try {
    const parsed = JSON.parse(raw) as Provider[];
    return Array.isArray(parsed) ? parsed : seedProviders();
  } catch {
    return seedProviders();
  }
}

function saveProviders(list: Provider[]) {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(PROVIDERS_KEY, JSON.stringify(list));
  }
}

export function addProvider(p: Omit<Provider, "id">): Provider[] {
  const provider: Provider = { ...p, id: `p-${Date.now().toString(36)}` };
  const next = [...getProviders(), provider];
  saveProviders(next);
  return next;
}

export function updateProvider(id: string, patch: Partial<Provider>): Provider[] {
  const next = getProviders().map((p) => (p.id === id ? { ...p, ...patch } : p));
  saveProviders(next);
  return next;
}

// "Remove" is a soft delete so existing assignments keep their history.
export function setProviderStatus(id: string, status: ProviderStatus): Provider[] {
  return updateProvider(id, { status });
}

export function getProviderById(id: string | null): Provider | undefined {
  if (!id) return undefined;
  return getProviders().find((p) => p.id === id);
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export function getRequests(): ServiceRequest[] {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return seedRequests();
  }
  const raw = localStorage.getItem(REQUESTS_KEY);
  if (!raw) {
    const s = seedRequests();
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(s));
    return s;
  }
  try {
    const parsed = JSON.parse(raw) as ServiceRequest[];
    return Array.isArray(parsed) ? parsed : seedRequests();
  } catch {
    return seedRequests();
  }
}

function saveRequests(list: ServiceRequest[]) {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(list));
  }
}

export function addRequest(r: ServiceRequest): ServiceRequest[] {
  const next = [r, ...getRequests()];
  saveRequests(next);
  return next;
}

export function updateRequest(
  id: string,
  patch: Partial<ServiceRequest>,
): ServiceRequest[] {
  const next = getRequests().map((r) => (r.id === id ? { ...r, ...patch } : r));
  saveRequests(next);
  return next;
}

// ---------------------------------------------------------------------------
// Availability / double-booking logic
// ---------------------------------------------------------------------------

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Two [start, start+duration] windows on the same day overlap? */
export function slotsOverlap(
  startA: string,
  hoursA: number,
  startB: string,
  hoursB: number,
): boolean {
  const a0 = toMinutes(startA);
  const a1 = a0 + hoursA * 60;
  const b0 = toMinutes(startB);
  const b1 = b0 + hoursB * 60;
  return a0 < b1 && b0 < a1;
}

/**
 * Is a provider free for a given date/time window? A provider is considered
 * busy if they have an ASSIGNED (or completed) request that overlaps.
 * `ignoreRequestId` lets the client portal check availability while excluding
 * the request being re-timed.
 */
export function isProviderFree(
  providerId: string,
  date: string,
  startTime: string,
  durationHours: number,
  requests: ServiceRequest[] = getRequests(),
  ignoreRequestId?: string,
): boolean {
  return !requests.some(
    (r) =>
      r.id !== ignoreRequestId &&
      r.assigned_provider_id === providerId &&
      (r.status === "assigned" || r.status === "completed") &&
      r.date === date &&
      slotsOverlap(r.start_time, r.duration_hours, startTime, durationHours),
  );
}

/** Active providers of a service who are free for the given slot. */
export function availableProvidersFor(
  service: ServiceType,
  date: string,
  startTime: string,
  durationHours: number,
  requests: ServiceRequest[] = getRequests(),
  providers: Provider[] = getProviders(),
): Provider[] {
  return providers.filter(
    (p) =>
      p.service === service &&
      p.status === "active" &&
      isProviderFree(p.id, date, startTime, durationHours, requests),
  );
}

const DAY_SLOTS = [
  "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
  "19:00", "20:00", "21:00", "22:00",
];

/** Start times on the same day where a specific provider would be free. */
export function alternativeTimesFor(
  providerId: string,
  date: string,
  durationHours: number,
  requests: ServiceRequest[] = getRequests(),
): string[] {
  return DAY_SLOTS.filter((slot) =>
    isProviderFree(providerId, date, slot, durationHours, requests),
  );
}

// ---------------------------------------------------------------------------
// Clients folder (CRM) — derived from requests, plus optional owner notes
// ---------------------------------------------------------------------------

export type ClientRecord = {
  phone: string;
  name: string;
  emirate: string;
  requestCount: number;
  lastService: ServiceType;
  lastDate: string;
  totalSpend: number;
  note: string;
};

export function getClientNotes(): Record<string, string> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(CLIENT_NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function setClientNote(phone: string, note: string) {
  const notes = getClientNotes();
  notes[phone] = note;
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(CLIENT_NOTES_KEY, JSON.stringify(notes));
  }
}

export function getClients(
  requests: ServiceRequest[] = getRequests(),
): ClientRecord[] {
  const notes = getClientNotes();
  const map = new Map<string, ClientRecord>();
  // requests are newest-first, so the first time we see a phone is the latest.
  for (const r of requests) {
    const existing = map.get(r.client_phone);
    if (existing) {
      existing.requestCount += 1;
      existing.totalSpend += r.total;
    } else {
      map.set(r.client_phone, {
        phone: r.client_phone,
        name: r.client_name,
        emirate: r.emirate,
        requestCount: 1,
        lastService: r.service,
        lastDate: r.date,
        totalSpend: r.total,
        note: notes[r.client_phone] ?? "",
      });
    }
  }
  return [...map.values()];
}

export function makeReference(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `AG-${s}`;
}
