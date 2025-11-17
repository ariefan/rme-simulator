import { NextResponse } from "next/server";
import { getCasesWithRelations } from "@/lib/cases";

export async function GET() {
  try {
    const allCases = await getCasesWithRelations();

    return NextResponse.json({ cases: allCases });
  } catch (error) {
    console.error("Failed to load cases:", error);
    return NextResponse.json(
      { error: "Gagal memuat data kasus" },
      { status: 500 }
    );
  }
}
