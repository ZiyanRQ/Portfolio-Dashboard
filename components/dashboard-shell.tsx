"use client"

import { AuthProvider } from "@/lib/auth-client"
import { DashboardProvider, useDashboard } from "@/lib/store"
import { DashboardHeader } from "@/components/dashboard-header"
import { FundSheet } from "@/components/dashboard/fund-sheet"
import { TooltipProvider } from "@/components/ui/tooltip"

function DashboardFooter() {
  const { resetAll } = useDashboard()
  return (
    <footer className="mt-8 border-t border-slate-200/80">
      <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-6 text-xs text-slate-400 md:px-10">
        <p className="max-w-2xl leading-relaxed">
          Source: Investment &amp; Portfolio Restructuring Proposal (Sept 2026). Illustrative analysis — not legal, tax or
          investment advice.
        </p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Reset this browser's inputs (builder, simulators, currency view) to the proposal defaults? Shared records are not affected."))
              resetAll()
          }}
          className="font-medium text-slate-500 hover:text-slate-900 hover:underline"
        >
          Reset all dashboard inputs
        </button>
      </div>
    </footer>
  )
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <DashboardProvider>
        <TooltipProvider>
          <div className="flex min-h-svh flex-col bg-[#f7f8fa]">
            <DashboardHeader />
            <main className="mx-auto flex w-full max-w-[1320px] min-w-0 flex-1 flex-col gap-8 px-5 py-8 md:px-10 md:py-10">
              {children}
            </main>
            <DashboardFooter />
          </div>
          <FundSheet />
        </TooltipProvider>
      </DashboardProvider>
    </AuthProvider>
  )
}
