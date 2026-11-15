import { requireActiveUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Clock,
  MapPin,
  Users,
  AlertCircle,
  CheckCircle,
  Gavel,
  TrendingUp,
} from "lucide-react";
import { getChiefJusticeDashboardData } from "@/lib/queries/chief-justice";

export const metadata = { title: "Chief Justice Dashboard" };

// Refresh every 30 seconds for live updates
export const revalidate = 30;

export default async function ChiefJusticeDashboard() {
  const user = await requireActiveUser();

  // Only Chief Justice/Admin can access
  if (user.role !== "admin") {
    redirect("/portal?denied=1");
  }

  const dashboardData = await getChiefJusticeDashboardData();

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep">
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Chief Justice Dashboard
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Real-time oversight of all court sessions and judicial operations across Ghana
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
        {/* National Statistics */}
        <section className="mb-12">
          <h2 className="mb-6 font-display text-2xl font-medium text-ink">
            National Overview
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Live Sessions Now",
                value: dashboardData.liveSessionsCount,
                icon: Activity,
                color: "from-green-500/10 to-green-500/5",
                iconColor: "text-green-600",
                trend: "+12% today",
              },
              {
                label: "Today's Sessions",
                value: dashboardData.todaySessionsCount,
                icon: Gavel,
                color: "from-bronze/10 to-bronze/5",
                iconColor: "text-bronze",
                trend: `${dashboardData.completedToday} completed`,
              },
              {
                label: "Active Courts",
                value: dashboardData.activeCourts,
                icon: MapPin,
                color: "from-gold/10 to-gold/5",
                iconColor: "text-gold",
                trend: "16 regions",
              },
              {
                label: "Pending Cases",
                value: dashboardData.pendingCases.toLocaleString(),
                icon: AlertCircle,
                color: "from-ink/10 to-ink/5",
                iconColor: "text-ink",
                trend: `${dashboardData.casesFiledToday} filed today`,
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className={`group overflow-hidden rounded-xl border border-line bg-gradient-to-br ${stat.color} p-7 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex size-14 items-center justify-center rounded-xl bg-white shadow-lg ring-1 ring-black/5">
                      <Icon className={`size-7 ${stat.iconColor}`} strokeWidth={1.5} />
                    </div>
                    <TrendingUp className="size-5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <p className="mt-6 font-label text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-display text-4xl font-medium text-ink">
                    {stat.value}
                  </p>
                  <p className="mt-2 text-[13px] text-muted">{stat.trend}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Court Sessions */}
        <section className="mb-12">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-green-500/10">
                <Activity className="size-5 text-green-600" strokeWidth={2} />
              </div>
              <div>
                <h2 className="font-display text-2xl font-medium text-ink">
                  Live Court Sessions
                </h2>
                <p className="text-[14px] text-muted">
                  Real-time status • Auto-refresh every 30 seconds
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="size-2 animate-pulse rounded-full bg-green-500"></div>
              <span className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-green-600">
                Live
              </span>
            </div>
          </div>

          {dashboardData.liveSessions.length === 0 ? (
            <div className="rounded-xl border border-line bg-white p-10 text-center">
              <CheckCircle className="mx-auto size-12 text-muted/30" strokeWidth={1.5} />
              <p className="mt-4 text-[15px] text-muted">
                No court sessions currently in progress
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {dashboardData.liveSessions.map((session) => (
                <div
                  key={session.id}
                  className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-green-500 hover:shadow-xl hover:shadow-green-500/10"
                >
                  {/* Left colored accent bar - green for live sessions */}
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-green-500 via-green-600 to-emerald-600" aria-hidden />
                  
                  <div className="pl-7 pr-6 py-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div className="size-2 animate-pulse rounded-full bg-green-500"></div>
                          <span className="font-label text-[10px] font-medium uppercase tracking-[0.12em] text-green-600">
                            In Session
                          </span>
                          <span className="font-label text-[11px] font-semibold tracking-wide text-gold">
                            {session.caseReference}
                          </span>
                        </div>
                        <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-ink group-hover:text-green-700">
                          {session.caseTitle}
                        </h3>
                      </div>
                    </div>

                    {/* Divider */}
                    <div className="my-4 h-px bg-gradient-to-r from-line via-green-500/20 to-line" aria-hidden />

                    <div className="space-y-2.5 text-[14px]">
                      <div className="flex items-center gap-2 text-muted">
                        <MapPin className="size-4 text-gold" />
                        <span>{session.courtName}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted">
                        <Clock className="size-4 text-gold" />
                        <span>
                          Started {new Date(session.startedAt).toLocaleTimeString("en-GH")} •{" "}
                          {session.type}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted">
                        <Users className="size-4 text-gold" />
                        <span>Presided by {session.judgeName}</span>
                      </div>
                    </div>

                    {/* Divider */}
                    <div className="my-4 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                    <Link
                      href={`/portal/cases/${session.caseId}`}
                      className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:text-gold"
                    >
                      View Case Details →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Regional Breakdown */}
        <section className="mb-12">
          <h2 className="mb-6 font-display text-2xl font-medium text-ink">
            Regional Activity
          </h2>
          <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line bg-paper-shade/60">
                  <th className="px-6 py-4 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    Region
                  </th>
                  <th className="px-6 py-4 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    Live Now
                  </th>
                  <th className="px-6 py-4 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    Today
                  </th>
                  <th className="px-6 py-4 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    Completed
                  </th>
                  <th className="px-6 py-4 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    Courts
                  </th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.regionalBreakdown.map((region) => (
                  <tr
                    key={region.name}
                    className="border-b border-line last:border-b-0 transition-colors hover:bg-paper/40"
                  >
                    <td className="px-6 py-4 font-medium text-ink">{region.name}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-2">
                        {region.liveSessions > 0 && (
                          <div className="size-2 animate-pulse rounded-full bg-green-500"></div>
                        )}
                        <span className="text-[15px] text-muted">{region.liveSessions}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[15px] text-muted">{region.todaySessions}</td>
                    <td className="px-6 py-4 text-[15px] text-muted">
                      {region.completedSessions}
                    </td>
                    <td className="px-6 py-4 text-[15px] text-muted">{region.courtsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Performance Metrics */}
        <section>
          <h2 className="mb-6 font-display text-2xl font-medium text-ink">
            Judicial Performance
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                label: "Average Case Duration",
                value: `${dashboardData.metrics.avgCaseDuration} days`,
                change: "-8% this month",
                positive: true,
              },
              {
                label: "Case Clearance Rate",
                value: `${dashboardData.metrics.clearanceRate}%`,
                change: "+5% this month",
                positive: true,
              },
              {
                label: "Pending Backlog",
                value: dashboardData.metrics.backlogCount.toLocaleString(),
                change: "-12% this quarter",
                positive: true,
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="overflow-hidden rounded-xl border border-line bg-gradient-to-br from-white to-paper p-7 shadow-sm"
              >
                <p className="font-label text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                  {metric.label}
                </p>
                <p className="mt-3 font-display text-3xl font-medium text-ink">{metric.value}</p>
                <p
                  className={`mt-2 text-[13px] ${
                    metric.positive ? "text-green-600" : "text-danger"
                  }`}
                >
                  {metric.change}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
