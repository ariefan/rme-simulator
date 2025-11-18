import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getDashboardStats, getInProgressCases } from "@/lib/dashboard";

export async function GET(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [stats, inProgressCases] = await Promise.all([
      getDashboardStats(session.session.userId),
      getInProgressCases(session.session.userId),
    ]);

    return NextResponse.json({
      stats,
      inProgressCases,
    });
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
