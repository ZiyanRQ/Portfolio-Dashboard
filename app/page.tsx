"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Coins,
  Droplets,
  Gauge,
  Landmark,
  Layers,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react"

import { RECONCILIATION_FLAGS } from "@/lib/data/governance"
import { LIMITS, PORTFOLIO_VALUE, SOCIETY } from "@/lib/data/portfolio"
import { fmtNum, fmtPct, fmtPP, fmtRate } from "@/lib/format"
import { buildFallback, buildFromSlots, computeMetrics } from "@/lib/model"
import { useAuth } from "@/lib/auth-client"
import { useDashboard } from "@/lib/store"
import { SoftBars, StackBar } from "@/components/dashboard/charts"
import { sleeveSegments } from "@/components/dashboard/common"
import {
  ButtonLink,
  Callout,
  Delta,
  Disclosure,
  Kpi,
  KpiStrip,
  PageHeader,
  PillTabs,
  ProvenanceLegend,
  StatusPill,
  UsageBar,
} from "@/components/dashboard/ui"

const STORY = [
  { label: "Current problem", href: "/portfolio/current" },
  { label: "Proposed portfolio", href: "/portfolio/proposed" },
  { label: "Improvement", href: "/portfolio/comparison" },
  { label: "Risk", href: "/risk/metrics" },
  { label: "Legal compliance", href: "/legal/framework" },
  { label: "Trustee decision", href: "/governance/decisions" },
  { label: "Implementation", href: "/implementation/plan" },
  { label: "Ongoing governance", href: "/governance/calendar" },
]

function Tile({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 text-slate-600 [&_svg]:size-5">
      {children}
    </span>
  )
}

/** Action-list row: icon tile, title + subline, and a button that reveals the detail. */
function DecisionRow({
  icon,
  title,
  sub,
  badge,
  children,
}: {
  icon: React.ReactNode
  title: React.ReactNode
  sub: React.ReactNode
  badge?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <li className="py-4">
      <div className="flex items-center gap-4">
        <Tile>{icon}</Tile>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="text-[15px] font-medium text-slate-900">{title}</div>
          <div className="text-sm leading-snug text-slate-500">{sub}</div>
          {badge && <div className="pt-1.5">{badge}</div>}
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:border-slate-300"
        >
          {open ? "Hide" : "Details"}
          <ChevronDown className={`size-3.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open && <div className="mt-3 ml-16 text-sm leading-relaxed text-slate-600">{children}</div>}
    </li>
  )
}

export default function OverviewPage() {
  const { model, state, money } = useDashboard()
  const { identity } = useAuth()
  const a = state.assumptions
  const { current: cur, proposed: pro, compliance: comp } = model

  // "If B17 is not confirmed" is always evaluated at zero qualifying assets elsewhere.
  const unconfirmed = useMemo(() => {
    const fb = buildFallback(buildFromSlots(state.slots), 0, a)
    return { info: fb, metrics: computeMetrics(fb.positions, a) }
  }, [state.slots, a])

  const b17Status = state.assumptionReg.B17?.status ?? "Unconfirmed"
  const breakeven = comp.proposed.breakeven
  const b17Met = state.b17 >= breakeven - 1
  const feeSaving = (cur.value * cur.regularWeight * a.regularPremium) / 100
  const { openFund } = useDashboard()
  const [chartView, setChartView] = useState<"holding" | "sleeve">("holding")
  const [listView, setListView] = useState<"problem" | "reading">("problem")
  const holdings = [...pro.positions].sort((x, y) => y.weight - x.weight)
  const utilTone = comp.proposed.tone === "green" ? "green" : comp.proposed.tone === "amber" ? "amber" : "red"

  return (
    <>
      <PageHeader
        eyebrow="Executive overview"
        title="Investment & portfolio restructuring — trustee summary"
        description={
          <>
            {identity.name} holds a {money(PORTFOLIO_VALUE)} securities portfolio in two Regular-plan equity funds. The
            proposal moves it to a diversified, Direct-plan Core Growth 70/30 allocation inside the two-gate legal
            framework — conditional on one unconfirmed fact (B17).
          </>
        }
        actions={
          <>
            <ButtonLink href="/portfolio/builder">
              <SlidersHorizontal className="size-4" /> Open builder
            </ButtonLink>
            <ButtonLink href="/legal/b17">
              <Landmark className="size-4" /> B17 simulator
            </ButtonLink>
          </>
        }
      />

      <nav aria-label="Story" className="-mt-2 overflow-x-auto">
        <ol className="flex min-w-max items-center gap-0.5 text-sm">
          {STORY.map((s, i) => (
            <li key={s.href} className="flex items-center gap-0.5">
              <Link href={s.href} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-white hover:text-slate-900">
                <span className="mr-1.5 text-slate-300 tabular-nums">{i + 1}</span>
                {s.label}
              </Link>
              {i < STORY.length - 1 && <ChevronRight className="size-3.5 text-slate-300" />}
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid overflow-hidden rounded-3xl border border-slate-200/80 bg-white lg:grid-cols-[minmax(0,1fr)_440px]">
        {/* Left: headline figures, chart, lists */}
        <div className="min-w-0 divide-y divide-slate-200/70">
          <div className="grid gap-px bg-slate-200/70 sm:grid-cols-3">
            <Kpi size="lg" label="Total portfolio value" value={money(PORTFOLIO_VALUE)} sub={`Statement ${SOCIETY.statementDate}`} provenance="measured" />
            <Kpi
              size="lg"
              label="Proposed equity allocation"
              value={fmtPct(pro.equity, 0)}
              delta={<Delta value={pro.equity - cur.equity} display={`${(Math.abs(pro.equity - cur.equity) * 100).toFixed(0)} pp`} goodWhen="none" />}
              sub={`Income ${fmtPct(pro.fixedIncome, 0)} · liquidity ${fmtPct(pro.liquidity, 0)}`}
              provenance="calculated"
              href="/portfolio/proposed"
            />
            <Kpi
              size="lg"
              label="Proposed whole-portfolio beta"
              value={`~${fmtNum(pro.beta)}`}
              delta={<Delta value={pro.beta - cur.beta} display={fmtPct(1 - pro.beta / cur.beta, 0)} goodWhen="down" />}
              sub={`${fmtPct(1 - pro.beta / cur.beta, 0)} less equity sensitivity`}
              provenance="estimated"
              tone="green"
              href="/risk/attribution"
            />
          </div>

          <section className="space-y-8 px-6 py-8 md:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-medium tracking-tight text-slate-900">
                  {chartView === "holding" ? "Proposed holdings by weight" : "Allocation by sleeve — current vs proposed"}
                </h3>
                <p className="text-sm text-slate-500">
                  {chartView === "holding"
                    ? `${pro.positions.length} holdings · all Direct plans. The pale track marks the ${LIMITS.maxPosition}% single-fund limit; click a bar for the fund profile.`
                    : "Proposed weights follow the builder; colour follows the sleeve on every chart."}
                </p>
              </div>
              <PillTabs
                value={chartView}
                onChange={setChartView}
                options={[
                  { value: "holding", label: "By holding" },
                  { value: "sleeve", label: "By sleeve" },
                ]}
              />
            </div>
            {chartView === "holding" ? (
              <SoftBars
                className="pt-10"
                track={LIMITS.maxPosition / 100}
                trackLabel={`${LIMITS.maxPosition}% limit`}
                bars={holdings.map((p) => ({
                  key: p.key,
                  label: p.fund.shortName,
                  value: p.weight,
                  display: fmtPct(p.weight, p.weight < 0.1 ? 1 : 0),
                  detail: money(p.value),
                  onClick: p.fund.id === "base-ladder" ? undefined : () => openFund(p.fund.id),
                }))}
              />
            ) : (
              <div className="space-y-8 pb-2">
                <div>
                  <div className="mb-2 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-slate-800">Current</span>
                    <span className="text-slate-500">{cur.positions.length} holdings · all Regular plans</span>
                  </div>
                  <StackBar segments={sleeveSegments(cur)} height={28} />
                </div>
                <div>
                  <div className="mb-2 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-slate-800">Proposed</span>
                    <span className="text-slate-500">{pro.positions.length} holdings · all Direct plans</span>
                  </div>
                  <StackBar segments={sleeveSegments(pro)} height={28} />
                </div>
              </div>
            )}
          </section>

          <section className="space-y-5 px-6 py-8 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <PillTabs
                value={listView}
                onChange={setListView}
                options={[
                  { value: "problem", label: "The problem today" },
                  { value: "reading", label: "Reading this dashboard" },
                ]}
              />
              <span className="text-sm text-slate-400">
                {listView === "problem" ? "Section 1.1 and Section 8 diagnosis" : "Every figure is labelled by how it was obtained."}
              </span>
            </div>
            {listView === "problem" ? (
              <ul className="space-y-2">
                {[
                  {
                    icon: <Layers />,
                    tag: "Concentration",
                    text: `Two funds are ${fmtPct(cur.equity)} of the book; effective number of funds ≈ ${fmtNum(cur.effectiveN, 1)}.`,
                    value: fmtNum(cur.effectiveN, 1),
                    unit: "effective funds",
                  },
                  {
                    icon: <Coins />,
                    tag: "Cost",
                    text: `Every holding is a Regular plan — ${money(feeSaving)} a year of avoidable cost at ${a.regularPremium}%.`,
                    value: money(feeSaving),
                    unit: "a year",
                  },
                  {
                    icon: <Droplets />,
                    tag: "Liquidity",
                    text: `${fmtPct(cur.liquidity)} liquid (${money(cur.liquidity * cur.value)}) against a monthly payroll.`,
                    value: fmtPct(cur.liquidity),
                    unit: "liquid",
                  },
                  {
                    icon: <ShieldAlert />,
                    tag: "Compliance",
                    text: "100% in Circular 619-tier units — a breach of the 50% cap if the portfolio is the whole of trust money.",
                    value: "100%",
                    unit: "C619 tier",
                  },
                ].map((r) => (
                  <li key={r.tag} className="flex items-center gap-4 rounded-2xl px-2 py-2 hover:bg-slate-50">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.05)] [&_svg]:size-4">
                      {r.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium text-slate-900">{r.tag}</div>
                      <div className="text-sm leading-snug text-slate-500">{r.text}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[15px] font-medium text-slate-900 tabular-nums">{r.value}</div>
                      <div className="text-xs text-slate-400">{r.unit}</div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-4">
                <ProvenanceLegend />
                <Callout tone="neutral">
                  Portfolio Sharpe, Sortino and maximum drawdown are <strong>not computed</strong>: they need a portfolio
                  return series (open item O10). Alpha is a holdings-based attribution proxy, not a regression alpha.
                  Forward-looking figures are illustrative assumptions, not forecasts.
                </Callout>
              </div>
            )}
            <div className="flex justify-center pt-2">
              <ButtonLink href="/governance/open-items">
                View all — {RECONCILIATION_FLAGS.length} reconciliation notes on printed figures
              </ButtonLink>
            </div>
          </section>
        </div>

        {/* Right: trustee decision, action list, usage */}
        <aside className="min-w-0 divide-y divide-slate-200/70 border-slate-200/70 max-lg:border-t lg:border-l">
          <div className="space-y-5 px-6 py-8 md:px-8">
            <div className="space-y-1.5">
              <div className="text-sm text-slate-400">Trustee decision</div>
              <h3 className="text-2xl leading-snug font-normal tracking-tight text-slate-950">
                Recommended portfolio: Core Growth 70/30
              </h3>
              {model.modified && <div className="text-xs text-amber-700">(modified in the builder)</div>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
                <span className="size-1.5 rounded-full bg-amber-400" aria-hidden />
                Recommended — subject to confirmation
              </span>
              <ButtonLink href="/legal/b17" variant="dark">
                Open the B17 simulator <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          </div>

          <ul className="divide-y divide-slate-100 px-6 md:px-8">
            <DecisionRow
              icon={<CircleAlert className="text-red-600" />}
              title="Critical dependency — B17"
              sub={<>Base-tier assets of at least {money(breakeven)} outside this portfolio</>}
              badge={<StatusPill tone={b17Status === "Confirmed" ? "green" : "red"}>B17 {b17Status.toLowerCase()}</StatusPill>}
            >
              <p>
                Confirmation that the Society holds qualifying <strong>base-tier assets</strong> (bank deposits, G-Secs,
                T-Bills) of at least <strong>{money(breakeven)}</strong> outside this portfolio.
              </p>
              <p className="mt-1 text-slate-500">Value entered in simulator: {money(state.b17)}</p>
            </DecisionRow>
            <DecisionRow
              icon={<BadgeCheck className="text-emerald-600" />}
              title="If B17 is confirmed"
              sub="Hold the allocation 100% in Direct-Growth funds"
              badge={b17Met ? <StatusPill tone="green">Matches your input</StatusPill> : undefined}
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>Hold the allocation 100% in Direct-Growth funds ({pro.positions.length} holdings).</li>
                <li>
                  Circular 619 utilisation at breakeven: {fmtPct(a.workingCeiling / 100, 0)} of total trust money — at the
                  working ceiling, inside the 50% legal limit.
                </li>
                <li>
                  Equity {fmtPct(pro.equity, 0)} · beta {fmtNum(pro.beta)} · expected return ~{fmtRate(pro.expectedReturn)} (illustrative).
                </li>
                <li>No migration into the base tier is required.</li>
              </ul>
            </DecisionRow>
            <DecisionRow
              icon={<Gauge className="text-amber-600" />}
              title="If B17 is not confirmed"
              sub={<>Compliance fallback: {money(unconfirmed.info.migration)} into the base tier</>}
              badge={!b17Met ? <StatusPill tone="amber">Matches your input</StatusPill> : undefined}
            >
              <ul className="list-disc space-y-1 pl-4">
                <li>
                  Adopt the compliance fallback: scale the fund sleeve to {fmtPct(unconfirmed.info.fundShare, 0)} (
                  {money(unconfirmed.info.fundShare * PORTFOLIO_VALUE)}).
                </li>
                <li>
                  Place <strong>{money(unconfirmed.info.migration)}</strong> in a direct G-Sec/SDL ladder and scheduled-bank
                  FD ladder.
                </li>
                <li>
                  Equity falls to {fmtPct(unconfirmed.metrics.equity, 1)}; beta {fmtNum(unconfirmed.metrics.beta)}; expected
                  return ~{fmtRate(unconfirmed.metrics.expectedReturn)} (illustrative).
                </li>
                <li>Fund choices and their relative weights are unchanged.</li>
              </ul>
            </DecisionRow>
          </ul>

          <div className="space-y-6 px-6 py-8 md:px-8">
            <div className="space-y-1">
              <h3 className="text-lg font-medium tracking-tight text-slate-900">Circular 619 utilisation — proposed</h3>
              <p className="text-sm text-slate-500">At B17 = {money(state.b17)} of base-tier assets elsewhere</p>
            </div>
            <UsageBar
              label="Share of total trust money"
              value={fmtPct(comp.proposed.util, 1)}
              limit="100%"
              fraction={comp.proposed.util}
              tone={utilTone}
              markers={[
                { at: a.workingCeiling / 100, label: `${a.workingCeiling}% working` },
                { at: 0.5, label: "50% legal" },
              ]}
            />
            <UsageBar
              label="Base-tier assets entered (B17)"
              value={money(state.b17, { secondary: false })}
              limit={money(breakeven)}
              fraction={breakeven > 0 ? state.b17 / breakeven : 1}
              tone={b17Met ? "green" : "blue"}
            />
            <p className="text-sm text-slate-500">{comp.proposed.label}</p>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1 text-sm leading-snug text-slate-600">
                Must migrate to base tier <strong className="font-semibold text-slate-900">{money(comp.proposed.migration)}</strong>
                <span className="text-slate-400"> · total trust money {money(comp.proposed.total)}</span>
              </div>
              <ButtonLink href="/legal/capacity" className="h-10 px-4">
                Capacity
              </ButtonLink>
            </div>
          </div>
        </aside>
      </div>

      <Disclosure summary="All key metrics" hint="12 more, including current-portfolio figures">
        <KpiStrip className="grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          <Kpi label="Proposed largest holding" value={fmtPct(pro.largest?.weight ?? 0, 0)} sub={pro.largest?.fund.shortName} provenance="calculated" tone="green" href="/risk/concentration" />
          <Kpi label="B17 status" value={b17Status} sub={`Needs ≥ ${money(breakeven)} base-tier assets elsewhere`} provenance="unconfirmed" tone={b17Status === "Confirmed" ? "green" : "red"} href="/legal/b17" />
          <Kpi label="Current equity allocation" value={fmtPct(cur.equity)} sub="Two equity funds" provenance="measured" tone="red" href="/portfolio/current" />
          <Kpi label="Current liquidity" value={fmtPct(cur.liquidity)} sub={money(cur.liquidity * cur.value)} provenance="measured" tone="red" href="/risk/liquidity" />
          <Kpi label="Proposed liquidity" value={fmtPct(pro.liquidity, 0)} sub={money(pro.liquidity * pro.value)} provenance="calculated" href="/risk/liquidity" />
          <Kpi label="Current portfolio beta" value={`~${fmtNum(cur.beta)}`} sub="Holdings-based, equity market" provenance="estimated" href="/risk/attribution" />
          <Kpi label="Proposed equity-sleeve beta" value={`~${pro.equitySleeveBeta === null ? "—" : fmtNum(pro.equitySleeveBeta)}`} sub="Portfolio beta ÷ equity weight" provenance="estimated" href="/risk/attribution" />
          <Kpi label="Alpha-attribution proxy" value={fmtPP(pro.alphaProxy)} sub={`Current ${fmtPP(cur.alphaProxy)}* (before Regular-plan fees)`} provenance="estimated" href="/risk/attribution" />
          <Kpi label="Current largest holding" value={fmtPct(cur.largest?.weight ?? 0)} sub={cur.largest?.fund.shortName} provenance="measured" tone="red" href="/risk/concentration" />
          <Kpi label="Annual saving, Regular → Direct" value={money(feeSaving)} sub={`At ${a.regularPremium}% TER differential (PDF prints ~${money(6e5)}–${money(7e5)}, see R1)`} provenance="assumption" href="/portfolio/costs" />
          <Kpi
            label="Circular 619 compliance"
            value={comp.current.tone === "red" ? "Current: breach" : comp.current.tone === "amber" ? "Current: near limit" : "Current: compliant"}
            sub={`Current ${fmtPct(comp.current.util, 0)} · proposed ${fmtPct(comp.proposed.util, 0)} of trust money`}
            provenance="unconfirmed"
            tone={comp.current.tone}
            href="/legal/capacity"
          />
          <Kpi label="Effective number of funds" value={`${fmtNum(cur.effectiveN, 1)} → ${fmtNum(pro.effectiveN, 1)}`} sub={`HHI ${Math.round(cur.hhi)} → ${Math.round(pro.hhi)}`} provenance="calculated" tone="green" href="/risk/concentration" />
        </KpiStrip>
      </Disclosure>
    </>
  )
}
