"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Popover } from "@base-ui/react/popover"
import {
  ChevronDown,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  UserRound,
} from "lucide-react"

import { PROTECTED_PREFIXES, useAuth } from "@/lib/auth-client"
import { PORTFOLIO_VALUE } from "@/lib/data/portfolio"
import { CURRENCIES, fmtDate, todayISO, type Currency } from "@/lib/format"
import { useDashboard } from "@/lib/store"
import { cn } from "@/lib/utils"
import { NumberField, Segmented } from "@/components/dashboard/ui"

function FxPopover() {
  const { state, set, rateInfo, rates, refreshFx } = useDashboard()
  const live = state.liveRates
  const code = state.currency === "INR" ? "GBP" : state.currency

  return (
    <Popover.Root>
      <Popover.Trigger className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:outline-none">
        <span className={cn("size-1.5 rounded-full", rateInfo.mode === "live" ? "bg-emerald-500" : "bg-slate-400")} />
        <span className="hidden tabular-nums xl:inline">
          1 {code} = ₹{rates[code].toFixed(2)}
        </span>
        <span className="xl:hidden">FX</span>
        <span className="hidden text-slate-400 2xl:inline">
          · {rateInfo.mode === "live" ? "Live" : "Fixed"} · {fmtDate(rateInfo.asOf)}
        </span>
        <ChevronDown className="size-3.5 text-slate-400" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="end" className="z-50">
          <Popover.Popup className="w-80 space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-lg outline-none">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">Exchange rate</span>
              <Segmented
                size="xs"
                ariaLabel="Rate mode"
                value={state.fxMode}
                onChange={(v) => set({ fxMode: v })}
                options={[
                  { value: "fixed", label: "Fixed presentation" },
                  { value: "live", label: "Live" },
                ]}
              />
            </div>
            <p className="text-xs text-slate-500">
              All figures are held in INR and converted for display. The fixed presentation rate keeps trustee packs
              reproducible; the live rate follows the latest published reference rate.
            </p>

            <div className={cn("space-y-1.5 rounded-md border p-2.5", state.fxMode === "live" ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200")}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Live rate</span>
                <button
                  type="button"
                  onClick={refreshFx}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                >
                  <RefreshCw className={cn("size-3", state.fxStatus === "loading" && "animate-spin")} /> Refresh
                </button>
              </div>
              {live ? (
                <>
                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                    <span>1 GBP = ₹{live.GBP.toFixed(2)}</span>
                    <span>1 USD = ₹{live.USD.toFixed(2)}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {live.source} · rate date {fmtDate(live.asOf)}
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-500">
                  {state.fxStatus === "error" ? "Live rate unavailable (offline or blocked)." : "Fetching…"}
                </div>
              )}
            </div>

            <div className={cn("space-y-2 rounded-md border p-2.5", state.fxMode === "fixed" ? "border-blue-200 bg-blue-50/40" : "border-slate-200")}>
              <span className="text-xs font-semibold text-slate-700">Fixed presentation rate</span>
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label="₹ per GBP"
                  value={state.fixedRates.GBP}
                  step={0.01}
                  onChange={(v) =>
                    v > 0 && set({ fixedRates: { ...state.fixedRates, GBP: v, asOf: todayISO(), source: "Manual presentation rate" } })
                  }
                />
                <NumberField
                  label="₹ per USD"
                  value={state.fixedRates.USD}
                  step={0.01}
                  onChange={(v) =>
                    v > 0 && set({ fixedRates: { ...state.fixedRates, USD: v, asOf: todayISO(), source: "Manual presentation rate" } })
                  }
                />
              </div>
              <div className="text-[11px] text-slate-500">
                {state.fixedRates.source}
                {state.fixedRates.asOf && ` · ${fmtDate(state.fixedRates.asOf)}`}
              </div>
              {live && (
                <button
                  type="button"
                  onClick={() =>
                    set({
                      fixedRates: {
                        GBP: Number(live.GBP.toFixed(2)),
                        USD: Number(live.USD.toFixed(2)),
                        asOf: live.asOf,
                        source: `Locked from ${live.source}`,
                      },
                    })
                  }
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Lock today&apos;s live rate as the presentation rate
                </button>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function AuthControl() {
  const { user, loading, signOut } = useAuth()
  if (loading) return null
  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:border-slate-300 "
      >
        <LogIn className="size-3.5" /> Sign in
      </Link>
    )
  }
  return (
    <div className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white pl-3 text-xs text-slate-700">
      <UserRound className="size-3.5 text-slate-400" />
      <span className="max-w-24 truncate font-medium">{user}</span>
      <button
        type="button"
        onClick={() => signOut()}
        title="Sign out"
        className="ml-1 inline-flex h-full items-center gap-1 rounded-r-xl border-l border-slate-200 px-2.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      >
        <LogOut className="size-3.5" />
        <span className="hidden sm:inline">Sign out</span>
      </button>
    </div>
  )
}

const NAV = [
  { title: "Overview", href: "/" },
  { title: "Portfolio", href: "/portfolio" },
  { title: "Risk & Performance", href: "/risk" },
  { title: "Legal & Compliance", href: "/legal" },
  { title: "Fund Research", href: "/research" },
  { title: "Implementation", href: "/implementation" },
  { title: "Governance", href: "/governance" },
] as const

function MainNav() {
  const pathname = usePathname()
  const { user, loading } = useAuth()
  return (
    <nav aria-label="Main" className="-mb-px min-w-0 overflow-x-auto">
      <ul className="flex min-w-max items-center gap-7">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
          const locked = !loading && !user && PROTECTED_PREFIXES.includes(item.href)
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={locked ? `${item.title} — sign in required` : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 border-b-2 py-5 text-[15px] whitespace-nowrap transition-colors",
                  active ? "border-slate-900 text-slate-950" : "border-transparent text-slate-500 hover:text-slate-900"
                )}
              >
                {item.title}
                {locked && <Lock className="size-3 text-slate-300" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function DashboardHeader() {
  const { state, set, money } = useDashboard()
  const { identity, identityRevealed } = useAuth()
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="border-b border-slate-100">
        <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-2.5 md:px-10">
          <div className="flex min-w-0 flex-1 items-center gap-x-3 text-xs">
            <Link href="/" className="shrink-0 font-semibold text-slate-900">
              Trust Portfolio Analytics
            </Link>
            <span className="hidden text-slate-300 sm:inline">/</span>
            <span className="hidden shrink-0 font-medium text-slate-700 sm:inline">{identity.name}</span>
            <span className="hidden min-w-0 truncate text-slate-400 lg:inline">
              {identityRevealed ? identity.reference : "Identifying details hidden — sign in to view"} · Securities portfolio ·{" "}
              {money(PORTFOLIO_VALUE)} · Draft for trustee review, Sept 2026
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Segmented<Currency>
              ariaLabel="Currency"
              value={state.currency}
              onChange={(v) => set({ currency: v })}
              options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))}
            />
            <FxPopover />
            <AuthControl />
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[1320px] px-5 md:px-10">
        <MainNav />
      </div>
    </header>
  )
}
