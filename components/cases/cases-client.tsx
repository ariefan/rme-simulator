"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/lib/auth-client";
import type { CaseWithRelations } from "@/lib/cases";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "orientasi", title: "Orientasi Kasus" },
  { id: "anamnesis", title: "Anamnesis" },
  { id: "pemeriksaan", title: "Pemeriksaan" },
  { id: "diagnosis", title: "Diagnosis" },
  { id: "rencana", title: "Rencana Tatalaksana" },
  { id: "refleksi", title: "Refleksi" },
] as const;

type CasesClientProps = {
  cases: CaseWithRelations[];
};

type AnswerMap = Record<number, Record<string, string>>;
type UnlockMap = Record<number, number>;

export function CasesClient({ cases }: CasesClientProps) {
  const { data: session, isPending } = useSession();

  const [search, setSearch] = useState("");
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(
    cases[0]?.id ?? null
  );
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [unlockedTabs, setUnlockedTabs] = useState<UnlockMap>({});

  const filteredCases = useMemo(() => {
    if (!search) return cases;
    const term = search.toLowerCase();
    return cases.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.department.toLowerCase().includes(term) ||
        item.setting.toLowerCase().includes(term)
    );
  }, [cases, search]);

  const selectedCase =
    cases.find((item) => item.id === selectedCaseId) ?? filteredCases[0];

  useEffect(() => {
    if (!selectedCase) {
      setSelectedCaseId(null);
      return;
    }
    setActiveTabIndex(0);
    setAnswers((prev) => {
      if (prev[selectedCase.id]) return prev;
      const defaults = TABS.reduce<Record<string, string>>((acc, tab) => {
        acc[tab.id] = "";
        return acc;
      }, {});
      return { ...prev, [selectedCase.id]: defaults };
    });
    setUnlockedTabs((prev) =>
      prev[selectedCase.id] ? prev : { ...prev, [selectedCase.id]: 1 }
    );
  }, [selectedCase?.id]);

  const selectedAnswers = selectedCase
    ? answers[selectedCase.id] ?? {}
    : {};
  const unlockedCount = selectedCase
    ? unlockedTabs[selectedCase.id] ?? 1
    : 1;

  const currentTab = TABS[activeTabIndex];
  const currentAnswer = currentTab ? selectedAnswers[currentTab.id] ?? "" : "";

  const handleAnswerChange = (value: string) => {
    if (!selectedCase || !currentTab) return;
    setAnswers((prev) => ({
      ...prev,
      [selectedCase.id]: {
        ...(prev[selectedCase.id] ?? {}),
        [currentTab.id]: value,
      },
    }));
  };

  const canSave =
    currentAnswer.trim().length > 0 && Boolean(selectedCase && currentTab);

  const handleSaveAndNext = () => {
    if (!selectedCase || !currentTab || !canSave) return;
    setUnlockedTabs((prev) => {
      const nextCount = Math.min(TABS.length, activeTabIndex + 2);
      const currentCount = prev[selectedCase.id] ?? 1;
      if (nextCount <= currentCount) return prev;
      return { ...prev, [selectedCase.id]: nextCount };
    });
    if (activeTabIndex < TABS.length - 1) {
      setActiveTabIndex((idx) => idx + 1);
    }
  };

  if (isPending) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-muted-foreground">
          <Loader2 className="mb-2 h-5 w-5 animate-spin" />
          Memuat data sesi...
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Silakan masuk terlebih dahulu sebelum mengakses daftar kasus.
        </AlertDescription>
      </Alert>
    );
  }

  if (!selectedCase) {
    return (
      <Alert>
        <AlertDescription>
          Belum ada data kasus di basis data. Jalankan seeder untuk mengisi
          contoh kasus.
        </AlertDescription>
      </Alert>
    );
  }

  const listHeight = "calc(100vh - 220px)";
  const progress = (unlockedCount / TABS.length) * 100;

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <aside className="w-full rounded-3xl bg-slate-900 p-6 text-slate-100 lg:max-w-sm">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">
              RME SIMULATOR
            </p>
            <h2 className="text-2xl font-bold text-white">
              Bank Kasus Klinik
            </h2>
          </div>
          <Card className="bg-slate-950/50 text-slate-100">
            <CardContent className="space-y-2 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">
                Profil Peserta
              </p>
              <p className="text-sm font-semibold">
                {session.user.name ?? "Koas"}
              </p>
              <p className="text-xs text-slate-400">
                {session.user.email ?? "email@kampus.ac.id"}
              </p>
            </CardContent>
          </Card>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Daftar Kasus
            </p>
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul atau departemen..."
              className="mt-2 border-none bg-slate-800/80 text-slate-100 placeholder:text-slate-400"
            />
          </div>
        </div>
        <ScrollArea
          className="mt-5 pr-3"
          style={{ height: listHeight }}
        >
          <div className="space-y-3">
            {filteredCases.map((item) => {
              const isActive = item.id === selectedCase.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedCaseId(item.id)}
                  className={cn(
                    "w-full rounded-2xl border px-4 py-3 text-left transition",
                    isActive
                      ? "border-emerald-400 bg-emerald-200/20 text-white"
                      : "border-transparent bg-slate-800/60 hover:bg-slate-800/80"
                  )}
                >
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-slate-300">
                    {item.department} • {item.setting}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge variant="outline" className="border-slate-600">
                      SKDI {item.skdiLevel ?? "-"}
                    </Badge>
                    <Badge variant="outline" className="border-slate-600">
                      {item.difficulty}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </aside>

      <section className="flex-1 rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-100 dark:bg-slate-950 dark:ring-slate-800">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {selectedCase.department} • {selectedCase.setting}
            </p>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              {selectedCase.title}
            </h1>
            <div className="flex flex-wrap gap-2">
              <Badge>SKDI {selectedCase.skdiLevel ?? "-"}</Badge>
              {selectedCase.skdiCondition ? (
                <Badge variant="outline">{selectedCase.skdiCondition}</Badge>
              ) : null}
              <Badge variant="outline">{selectedCase.difficulty}</Badge>
              <Badge variant="outline">{selectedCase.encounterType}</Badge>
            </div>
          </div>
          <div className="w-full rounded-2xl border bg-muted/40 p-4 text-sm lg:max-w-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-muted-foreground">
                Progres Tab
              </span>
              <span className="text-xs text-muted-foreground">
                {unlockedCount}/{TABS.length}
              </span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {TABS.map((tab, idx) => {
                const status =
                  idx + 1 < unlockedCount
                    ? "done"
                    : idx + 1 === unlockedCount
                    ? "current"
                    : "locked";
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => status !== "locked" && setActiveTabIndex(idx)}
                    disabled={status === "locked"}
                    className={cn(
                      "flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition",
                      status === "done" && "border-emerald-300 bg-emerald-50 text-emerald-800",
                      status === "current" && "border-primary bg-primary/10 text-primary",
                      status === "locked" && "border-muted text-muted-foreground/70"
                    )}
                  >
                    {status === "done" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <span className="text-[10px]">{idx + 1}</span>
                    )}
                    {tab.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-4 rounded-2xl border bg-muted/20 p-4">
          <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">
                Sinopsis:
              </span>{" "}
              {selectedCase.synopsis}
            </p>
            <p>
              <span className="font-semibold text-foreground">
                Keluhan utama:
              </span>{" "}
              {selectedCase.chiefComplaint}
            </p>
            {selectedCase.workingDiagnosis ? (
              <p>
                <span className="font-semibold text-foreground">
                  Diagnosis kerja:
                </span>{" "}
                {selectedCase.workingDiagnosis}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          <Card>
            <CardContent className="space-y-4 p-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Tab {activeTabIndex + 1} dari {TABS.length}
                </p>
                <h2 className="text-2xl font-bold text-foreground">
                  {currentTab.title}
                </h2>
              </div>
              <Textarea
                value={currentAnswer}
                onChange={(event) => handleAnswerChange(event.target.value)}
                placeholder="Tuliskan jawaban Anda..."
                className="min-h-[160px]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Lengkapi jawaban untuk membuka tab berikutnya.
                </p>
                <Button
                  onClick={handleSaveAndNext}
                  disabled={!canSave}
                >
                  {activeTabIndex === TABS.length - 1
                    ? "Simpan & tandai selesai"
                    : "Simpan & lanjut ke tab berikutnya"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
