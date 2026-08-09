import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Baby,
  Home,
  Wrench,
  ShieldCheck,
  Star,
  Search,
  CalendarCheck,
  UserCheck,
  Sparkles,
  ArrowRight,
  BadgeCheck,
  Clock,
  Phone,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// Home Services storefront — the standalone product homepage.
// (The original single-nanny booking app lives unchanged on the `main` branch
// and keeps its own URL; this branch deploys as its own "Home Services" site.)
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Yalla Home Services — Nannies, Cleaning & Maintenance in the UAE" },
      {
        name: "description",
        content:
          "One trusted team for your home: verified nannies, professional cleaners and maintenance pros across Dubai, Abu Dhabi & Sharjah. Browse real profiles, pick who you like, and we handle the rest.",
      },
      {
        property: "og:title",
        content: "Yalla Home Services — Nannies, Cleaning & Maintenance",
      },
      {
        property: "og:description",
        content:
          "Verified nannies, cleaners and maintenance pros across the UAE. Browse profiles, choose your pro, we assign & confirm.",
      },
    ],
  }),
  component: HomeLanding,
});

const SERVICES = [
  {
    key: "nanny",
    icon: Baby,
    title: "Nannies & childcare",
    desc: "Vetted, insured nannies by the hour — day, night, newborns and playdates.",
    color: "#0f766e",
  },
  {
    key: "cleaning",
    icon: Home,
    title: "Home cleaning",
    desc: "Trained cleaners for regular homes, deep cleans and move-in / move-out.",
    color: "#0369a1",
  },
  {
    key: "maintenance",
    icon: Wrench,
    title: "Maintenance & repairs",
    desc: "AC servicing, plumbing, electrical and handyman — same-day fixes.",
    color: "#b45309",
  },
] as const;

const STEPS = [
  {
    icon: Search,
    title: "Browse real profiles",
    desc: "See each pro's rating, experience, languages and skills — not a faceless queue.",
  },
  {
    icon: UserCheck,
    title: "Pick who you like",
    desc: "Choose your favourite and a time. If they're busy, we show you free alternatives.",
  },
  {
    icon: CalendarCheck,
    title: "We confirm & assign",
    desc: "Our team locks in your pro and confirms — no double-bookings, no surprises.",
  },
];

function HomeLanding() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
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
            <Button asChild size="sm" className="ml-1">
              <Link to="/agency">Browse pros</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-secondary/70 to-background">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <Badge className="mb-5 gap-1 bg-primary/10 text-primary hover:bg-primary/10">
            <ShieldCheck className="size-3.5" /> Verified & insured · Dubai · Abu Dhabi · Sharjah
          </Badge>
          <h1 className="max-w-3xl font-serif text-4xl font-semibold leading-tight text-foreground sm:text-6xl">
            One trusted team for everything at home.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Nannies, cleaning and maintenance — browse real profiles, choose the
            person you like, and we assign and confirm. No double-bookings.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="gap-2">
              <Link to="/agency">
                Browse & book a pro <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/agency-portal">Track a request</Link>
            </Button>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Star className="size-4 fill-amber-500 text-amber-500" /> 4.9 average rating
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="size-4 text-primary" /> Background-checked pros
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4 text-primary" /> Same-week availability
            </span>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-serif text-2xl font-semibold text-foreground sm:text-3xl">
          What do you need?
        </h2>
        <p className="mt-2 text-muted-foreground">
          Three services, one team you can trust.
        </p>
        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.key}
                to="/agency"
                className="group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span
                  className="grid size-12 place-items-center rounded-xl text-white"
                  style={{ background: s.color }}
                >
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  {s.title}
                </h3>
                <p className="mt-1.5 flex-1 text-sm text-muted-foreground">
                  {s.desc}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                  Browse pros
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-secondary/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="font-serif text-2xl font-semibold text-foreground sm:text-3xl">
            How it works
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <span className="font-mono text-sm text-muted-foreground">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="mt-10">
            <Button asChild size="lg" className="gap-2">
              <Link to="/agency">
                Get started <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Owner strip */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-border bg-card p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              Run an agency? This is your back office.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Review incoming requests, tap a name to assign an available pro,
              manage your roster (add / hold / remove) and keep a clients folder
              — all in one dashboard.
            </p>
          </div>
          <Button asChild variant="outline" size="lg">
            <Link to="/agency-admin">Open owner dashboard</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-3.5" />
            </span>
            <span>Yalla Home Services — demo</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-4" /> +971 5x xxx xxxx
            </span>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
