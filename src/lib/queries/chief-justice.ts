import { serverSupabase } from "@/lib/supabase/server";

export interface LiveSession {
  id: string;
  caseId: string;
  caseReference: string;
  caseTitle: string;
  courtName: string;
  judgeName: string;
  startedAt: string;
  type: string;
}

export interface RegionalStats {
  name: string;
  liveSessions: number;
  todaySessions: number;
  completedSessions: number;
  courtsCount: number;
}

export interface ChiefJusticeDashboard {
  liveSessionsCount: number;
  todaySessionsCount: number;
  activeCourts: number;
  pendingCases: number;
  casesFiledToday: number;
  completedToday: number;
  liveSessions: LiveSession[];
  regionalBreakdown: RegionalStats[];
  metrics: {
    avgCaseDuration: number;
    clearanceRate: number;
    backlogCount: number;
  };
}

const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Eastern",
  "Central",
  "Northern",
  "Upper East",
  "Upper West",
  "Volta",
  "Bono",
  "Bono East",
  "Ahafo",
  "Oti",
  "Savannah",
  "North East",
  "Western North",
];

export async function getChiefJusticeDashboardData(): Promise<ChiefJusticeDashboard> {
  const supabase = serverSupabase();

  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Get live sessions (hearings currently in progress)
    const { data: liveHearings, error: liveError } = await supabase
      .from("hearings")
      .select(
        `
        id,
        starts_at,
        duration_minutes,
        type,
        case:cases (
          id,
          reference,
          title,
          assigned_judge:profiles!cases_assigned_judge_id_fkey (
            full_name
          )
        ),
        court:courts (
          name
        )
      `
      )
      .eq("status", "scheduled")
      .lte("starts_at", now.toISOString())
      .gte(
        "starts_at",
        new Date(now.getTime() - 8 * 60 * 60 * 1000).toISOString() // Sessions started in last 8 hours
      );

    if (liveError) throw liveError;

    // Filter to actually live sessions (within duration window)
    const liveSessions: LiveSession[] = (liveHearings || [])
      .filter((h: any) => {
        const startTime = new Date(h.starts_at).getTime();
        const endTime = startTime + h.duration_minutes * 60 * 1000;
        return now.getTime() >= startTime && now.getTime() <= endTime;
      })
      .map((h: any) => ({
        id: h.id,
        caseId: h.case.id,
        caseReference: h.case.reference,
        caseTitle: h.case.title,
        courtName: h.court.name,
        judgeName: h.case.assigned_judge?.full_name || "Unassigned",
        startedAt: h.starts_at,
        type: h.type,
      }));

    // Get today's sessions count
    const { count: todaySessionsCount } = await supabase
      .from("hearings")
      .select("*", { count: "exact", head: true })
      .gte("starts_at", todayStart.toISOString())
      .lt("starts_at", new Date(todayStart.getTime() + 24 * 60 * 60 * 1000).toISOString());

    // Get completed sessions today
    const { count: completedToday } = await supabase
      .from("hearings")
      .select("*", { count: "exact", head: true })
      .eq("status", "held")
      .gte("starts_at", todayStart.toISOString());

    // Get active courts count
    const { count: activeCourts } = await supabase
      .from("courts")
      .select("*", { count: "exact", head: true });

    // Get pending cases
    const { count: pendingCases } = await supabase
      .from("cases")
      .select("*", { count: "exact", head: true })
      .in("status", ["submitted", "correction_requested", "accepted"]);

    // Get cases filed today
    const { count: casesFiledToday } = await supabase
      .from("cases")
      .select("*", { count: "exact", head: true })
      .gte("created_at", todayStart.toISOString());

    // Get regional breakdown
    const { data: courts } = await supabase
      .from("courts")
      .select("id, region")
      .order("region");

    const regionalBreakdown: RegionalStats[] = await Promise.all(
      GHANA_REGIONS.map(async (region) => {
        const regionCourts = (courts || []).filter((c: any) => c.region === region);
        const courtIds = regionCourts.map((c: any) => c.id);

        // Live sessions in this region
        const regionLiveSessions = liveSessions.filter((s: any) =>
          regionCourts.some((c: any) => s.courtName.includes(region))
        );

        // Today's sessions in this region
        const { count: todayCount } = await supabase
          .from("hearings")
          .select("*", { count: "exact", head: true })
          .in("court_id", courtIds.length > 0 ? courtIds : ["00000000-0000-0000-0000-000000000000"])
          .gte("starts_at", todayStart.toISOString())
          .lt("starts_at", new Date(todayStart.getTime() + 24 * 60 * 60 * 1000).toISOString());

        // Completed sessions today in this region
        const { count: completedCount } = await supabase
          .from("hearings")
          .select("*", { count: "exact", head: true })
          .in("court_id", courtIds.length > 0 ? courtIds : ["00000000-0000-0000-0000-000000000000"])
          .eq("status", "held")
          .gte("starts_at", todayStart.toISOString());

        return {
          name: region,
          liveSessions: regionLiveSessions.length,
          todaySessions: todayCount || 0,
          completedSessions: completedCount || 0,
          courtsCount: regionCourts.length,
        };
      })
    );

    // Calculate performance metrics
    const { data: caseDurations } = await supabase
      .from("cases")
      .select("created_at, updated_at")
      .eq("status", "closed")
      .gte("updated_at", new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString()); // Last 90 days

    const avgCaseDuration =
      caseDurations && caseDurations.length > 0
        ? Math.round(
            caseDurations.reduce((sum: any, c: any) => {
              const duration =
                (new Date(c.updated_at).getTime() - new Date(c.created_at).getTime()) /
                (24 * 60 * 60 * 1000);
              return sum + duration;
            }, 0) / caseDurations.length
          )
        : 0;

    // Clearance rate: cases closed vs cases filed in last 30 days
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const { count: filedLast30 } = await supabase
      .from("cases")
      .select("*", { count: "exact", head: true })
      .gte("created_at", thirtyDaysAgo.toISOString());

    const { count: closedLast30 } = await supabase
      .from("cases")
      .select("*", { count: "exact", head: true })
      .eq("status", "closed")
      .gte("updated_at", thirtyDaysAgo.toISOString());

    const clearanceRate =
      filedLast30 && filedLast30 > 0 ? Math.round(((closedLast30 || 0) / filedLast30) * 100) : 0;

    return {
      liveSessionsCount: liveSessions.length,
      todaySessionsCount: todaySessionsCount || 0,
      activeCourts: activeCourts || 0,
      pendingCases: pendingCases || 0,
      casesFiledToday: casesFiledToday || 0,
      completedToday: completedToday || 0,
      liveSessions,
      regionalBreakdown: regionalBreakdown.sort((a, b) => b.liveSessions - a.liveSessions),
      metrics: {
        avgCaseDuration,
        clearanceRate,
        backlogCount: pendingCases || 0,
      },
    };
  } catch (error) {
    console.error("Error fetching Chief Justice dashboard data:", error);
    // Return safe defaults
    return {
      liveSessionsCount: 0,
      todaySessionsCount: 0,
      activeCourts: 0,
      pendingCases: 0,
      casesFiledToday: 0,
      completedToday: 0,
      liveSessions: [],
      regionalBreakdown: GHANA_REGIONS.map((name) => ({
        name,
        liveSessions: 0,
        todaySessions: 0,
        completedSessions: 0,
        courtsCount: 0,
      })),
      metrics: {
        avgCaseDuration: 0,
        clearanceRate: 0,
        backlogCount: 0,
      },
    };
  }
}
