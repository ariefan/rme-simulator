import { AppHeader } from "@/components/app-shell/app-header";
import { AppSecondNav } from "@/components/app-shell/app-second-nav";
import { CasesClient } from "@/components/cases/cases-client";
import { getCasesWithRelations } from "@/lib/cases";

export default async function CasesPage() {
  const cases = await getCasesWithRelations();
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      <AppHeader />
      <AppSecondNav />
      <main className="mx-auto max-w-full px-4 py-8 sm:px-6 lg:px-8">
        <CasesClient cases={cases} />
      </main>
    </div>
  );
}
