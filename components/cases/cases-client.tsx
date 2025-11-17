"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "@/lib/auth-client";
import type { CaseWithRelations } from "@/lib/cases";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Prompt = {
  id: string;
  label: string;
};

type CaseTab = {
  id: string;
  title: string;
  summary: string;
  prompts: Prompt[];
};

type CasesClientProps = {
  cases: CaseWithRelations[];
};

type AnswerMap = Record<number, Record<string, string>>;
type UnlockMap = Record<number, number>;
type CaseProgressEntry = {
  caseId: number;
  answers?: Record<string, string>;
  unlockedTabs?: number;
};

export function CasesClient({ cases }: CasesClientProps) {
  const { data: session, isPending } = useSession();
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(
    cases[0]?.id ?? null
  );
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [unlockedTabs, setUnlockedTabs] = useState<UnlockMap>({});
  const [studentName, setStudentName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isProgressLoading, setIsProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const hasLoadedProgress = useRef(false);

  const [filterText, setFilterText] = useState("");
  const [encounterTypeFilter, setEncounterTypeFilter] = useState<string | null>(
    null
  );

  const encounterTypes = useMemo(() => {
    const types = new Set(cases.map((c) => c.encounterType));
    return Array.from(types);
  }, [cases]);

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const titleMatch = c.title
        .toLowerCase()
        .includes(filterText.toLowerCase());
      const encounterMatch =
        !encounterTypeFilter || c.encounterType === encounterTypeFilter;
      return titleMatch && encounterMatch;
    });
  }, [cases, filterText, encounterTypeFilter]);

  const selectedCase =
    cases.find((item) => item.id === selectedCaseId) ?? cases[0] ?? null;

  const caseTabs = useMemo(() => {
    if (!selectedCase) return [];
    return buildCaseTabs(selectedCase);
  }, [selectedCase]);

  useEffect(() => {
    if (!session) return;
    setStudentName((prev) => prev || session.user.name || "");
  }, [session]);

  useEffect(() => {
    if (!session || hasLoadedProgress.current) return;

    let isMounted = true;
    hasLoadedProgress.current = true;
    setIsProgressLoading(true);

    fetch("/api/progress")
      .then(async (response) => {
        if (!isMounted) return;
        if (!response.ok) {
          throw new Error("Failed to fetch progress");
        }

        const data = (await response.json()) as {
          progress?: CaseProgressEntry[];
        };

        const entries = data.progress ?? [];

        if (entries.length === 0) {
          setProgressError(null);
          return;
        }

        setAnswers((prev) => {
          const next = { ...prev };
          entries.forEach((entry) => {
            if (!entry.answers) return;
            next[entry.caseId] = {
              ...(next[entry.caseId] ?? {}),
              ...entry.answers,
            };
          });
          return next;
        });

        setUnlockedTabs((prev) => {
          const next = { ...prev };
          entries.forEach((entry) => {
            if (!entry.unlockedTabs) return;
            next[entry.caseId] = entry.unlockedTabs;
          });
          return next;
        });
        setProgressError(null);
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error("Failed to load progress", error);
        setProgressError(
          "Gagal memuat progres terbaru. Jawaban tetap tersimpan lokal hingga berhasil tersinkron."
        );
      })
      .finally(() => {
        if (isMounted) {
          setIsProgressLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [session]);

  useEffect(() => {
    if (!selectedCase || caseTabs.length === 0) return;
    const promptIds = caseTabs.flatMap((tab) => tab.prompts.map((p) => p.id));
    setAnswers((prev) => {
      const existing = prev[selectedCase.id] ?? {};
      const next = { ...existing };
      promptIds.forEach((id) => {
        if (!(id in next)) {
          next[id] = "";
        }
      });
      return { ...prev, [selectedCase.id]: next };
    });
    setUnlockedTabs((prev) =>
      prev[selectedCase.id] ? prev : { ...prev, [selectedCase.id]: 1 }
    );
    setActiveTabIndex(0);
  }, [selectedCase?.id, caseTabs]);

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
          Silakan masuk terlebih dahulu sebelum mengakses modul kasus.
        </AlertDescription>
      </Alert>
    );
  }

  if (!selectedCase) {
    return (
      <Alert>
        <AlertDescription>
          Belum ada data kasus. Jalankan seeder untuk memasukkan contoh kasus.
        </AlertDescription>
      </Alert>
    );
  }

  const unlockedCount = unlockedTabs[selectedCase.id] ?? 1;
  const progress = caseTabs.length
    ? Math.min(100, (unlockedCount / caseTabs.length) * 100)
    : 0;
  const currentTab = caseTabs[activeTabIndex];
  const currentAnswers = answers[selectedCase.id] ?? {};
  const prompts = currentTab?.prompts ?? [];
  const canSave =
    prompts.length > 0 &&
    prompts.every((prompt) => (currentAnswers[prompt.id] ?? "").trim().length > 0);

  const listHeight = "calc(100vh - 240px)";

  const handleAnswerChange = (promptId: string, value: string) => {
    setAnswers((prev) => {
      const caseAnswers = prev[selectedCase.id] ?? {};
      return {
        ...prev,
        [selectedCase.id]: {
          ...caseAnswers,
          [promptId]: value,
        },
      };
    });
  };

  const handleSaveAndNext = async () => {
    if (!canSave || !selectedCase) return;

    const caseId = selectedCase.id;
    const caseAnswers = answers[caseId] ?? {};
    const currentValue = unlockedTabs[caseId] ?? 1;
    const nextValue = Math.min(
      caseTabs.length,
      Math.max(currentValue, activeTabIndex + 2)
    );

    setIsSaving(true);
    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          caseId,
          answers: caseAnswers,
          unlockedTabs: nextValue,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save progress");
      }

      const payload = (await response.json()) as {
        progress?: CaseProgressEntry;
      };
      const saved = payload.progress;

      const unlockedFromServer =
        saved?.unlockedTabs && saved.unlockedTabs > 0
          ? saved.unlockedTabs
          : nextValue;

      setUnlockedTabs((prev) => ({
        ...prev,
        [caseId]: unlockedFromServer,
      }));

      if (saved?.answers) {
        setAnswers((prev) => ({
          ...prev,
          [caseId]: {
            ...(prev[caseId] ?? {}),
            ...saved.answers,
          },
        }));
      }

      setProgressError(null);
      toast.success("Jawaban disimpan");

      if (activeTabIndex < caseTabs.length - 1) {
        setActiveTabIndex((idx) => idx + 1);
      }
    } catch (error) {
      console.error("Failed to save answers", error);
      toast.error(
        "Gagal menyimpan jawaban ke server. Cek koneksi lalu coba ulang."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-[70vh] gap-6 text-slate-900 dark:text-slate-100">
      <aside className="flex w-[300px] flex-col bg-slate-900 text-slate-100 shadow dark:bg-slate-900/90">
        <div className="bg-slate-950/60 p-4">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Daftar Kasus
          </label>
          <input
            value={studentName}
            onChange={(event) => setStudentName(event.target.value)}
            placeholder="Masukkan nama Anda..."
            className="mt-2 w-full border border-slate-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <input
            value={filterText}
            onChange={(event) => setFilterText(event.target.value)}
            placeholder="Cari berdasarkan judul..."
            className="mt-2 w-full border border-slate-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <div className="mt-2">
            <Select
              value={encounterTypeFilter ?? "all"}
              onValueChange={(value) => {
                setEncounterTypeFilter(value === "all" ? null : value);
              }}
            >
              <SelectTrigger className="w-full border-slate-700 bg-transparent text-sm focus:ring-emerald-400">
                <SelectValue placeholder="Filter by encounter type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Encounter Types</SelectItem>
                {encounterTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex-1 overflow-hidden border border-slate-800/60 bg-slate-950/40">
          <div
            className="space-y-2 overflow-y-auto p-3"
            style={{ maxHeight: listHeight }}
          >
            {filteredCases.map((item) => {
              const isActive = item.id === selectedCase.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedCaseId(item.id)}
                  className={cn(
                    "w-full border px-3 py-2 text-left text-sm transition",
                    isActive
                      ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                      : "border-transparent bg-transparent text-slate-100 hover:bg-slate-800/80"
                  )}
                >
                  <p className="font-semibold">{item.title}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant={isActive ? "default" : "secondary"}>
                      SKDI {item.skdiLevel}
                    </Badge>
                    <Badge variant={isActive ? "default" : "secondary"}>
                      {item.department}
                    </Badge>
                    <Badge variant={isActive ? "default" : "secondary"}>
                      {item.setting}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      <section className="flex flex-1 flex-col gap-6">
        {/* Case Header */}
        <div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex-1 space-y-2">
              <h1 className="text-3xl font-semibold">
                {selectedCase.title}
              </h1>
              <p className="text-sm text-muted-foreground">
                {selectedCase.setting} • {selectedCase.department}
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant="outline">
                  SKDI {selectedCase.skdiLevel ?? "-"}
                </Badge>
                {selectedCase.skdiCondition ? (
                  <Badge variant="outline">{selectedCase.skdiCondition}</Badge>
                ) : null}
                <Badge variant="outline">{selectedCase.difficulty}</Badge>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="grid w-full max-w-sm grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="col-span-2 flex items-center justify-between">
                <span className="text-muted-foreground">Mahasiswa</span>
                <span className="font-semibold text-foreground">
                  {studentName || session.user.name || "-"}
                </span>
              </div>
              <div className="col-span-2">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Progress tab</span>
                  <span className="font-semibold">
                    {unlockedCount} / {caseTabs.length}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Skor kuis</span>
                <span className="font-semibold">-</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Performa</span>
                <Badge variant="outline">Belum dinilai</Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {caseTabs.map((tab, idx) => {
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
                  "flex items-center gap-2 border px-4 py-2 text-sm font-medium",
                  status === "done" &&
                  "border-emerald-400 bg-emerald-50 text-emerald-800",
                  status === "current" &&
                  "border-emerald-500 bg-emerald-100 text-emerald-800",
                  status === "locked" &&
                  "border-muted text-muted-foreground cursor-not-allowed"
                )}
              >
                {status === "done" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <span className="text-xs">{idx + 1}</span>
                )}
                {tab.title}
              </button>
            );
          })}
        </div>

        <div className="flex-1 bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">
                {currentTab?.title}
              </p>
              <p className="text-xs text-muted-foreground">
                Tab {activeTabIndex + 1} dari {caseTabs.length}
              </p>
            </div>
            <div className="bg-slate-50 p-4 text-sm leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-200">
              {currentTab?.summary}
            </div>
            <div className="space-y-4">
              <p className="text-sm font-semibold text-muted-foreground">
                Pertanyaan scaffolding (wajib diisi sebelum lanjut)
              </p>
              {isProgressLoading ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Menyelaraskan progres tersimpan...
                </div>
              ) : null}
              {progressError ? (
                <Alert variant="destructive">
                  <AlertDescription>{progressError}</AlertDescription>
                </Alert>
              ) : null}
              {prompts.map((prompt) => (
                <div key={prompt.id} className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    {prompt.label}
                  </label>
                  <Textarea
                    value={currentAnswers[prompt.id] ?? ""}
                    onChange={(event) =>
                      handleAnswerChange(prompt.id, event.target.value)
                    }
                    placeholder="Tuliskan jawaban Anda..."
                    className="min-h-[90px] resize-y bg-white dark:bg-slate-950 dark:text-slate-50 dark:border-slate-800"
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Simpan jawaban untuk membuka tab berikutnya.
              </p>
              <Button
                onClick={handleSaveAndNext}
                disabled={!canSave || isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : activeTabIndex === caseTabs.length - 1 ? (
                  "Simpan & tandai tab selesai"
                ) : (
                  "Simpan & lanjut ke tab berikutnya"
                )}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

type TabBlueprint = {
  id: string;
  title: string;
  summaryField: keyof CaseWithRelations | "synopsis";
  fallbackPrompts: string[];
  promptQuota?: number;
};

const TAB_BLUEPRINT: TabBlueprint[] = [
  {
    id: "tab1",
    title: "Pembukaan: Keluhan Utama & Data Dasar",
    summaryField: "chiefComplaint",
    fallbackPrompts: [
      "Apa faktor utama yang perlu segera Anda identifikasi dari keluhan utama pasien?",
      "Data anamnesis dasar apa yang perlu digali untuk memahami risiko pasien?",
    ],
  },
  {
    id: "tab2",
    title: "Anamnesis Lengkap",
    summaryField: "synopsis",
    fallbackPrompts: [
      "Sebutkan pertanyaan lanjutan yang ingin Anda ajukan pada pasien.",
      "Faktor risiko apa yang relevan dari riwayat pasien?",
    ],
  },
  {
    id: "tab3",
    title: "Pemeriksaan Fisik",
    summaryField: "keyExamFindings",
    fallbackPrompts: [
      "Pemeriksaan fisik apa yang harus diprioritaskan?",
      "Interpretasikan kemungkinan temuan penting dari pemeriksaan fisik.",
    ],
  },
  {
    id: "tab4",
    title: "Pemeriksaan Penunjang",
    summaryField: "keyLabResults",
    fallbackPrompts: [
      "Pemeriksaan penunjang apa yang akan Anda minta dan mengapa?",
      "Bagaimana hasil pemeriksaan tersebut memengaruhi diagnosis Anda?",
    ],
  },
  {
    id: "tab5",
    title: "Rencana Tata Laksana",
    summaryField: "managementSummary",
    fallbackPrompts: [
      "Rencana terapi apa yang Anda susun untuk 24 jam ke depan?",
      "Poin edukasi penting apa yang perlu disampaikan kepada pasien?",
    ],
  },
  {
    id: "tab6",
    title: "Refleksi & Umpan Balik",
    summaryField: "dischargeSummary",
    fallbackPrompts: [
      "Apa pembelajaran utama dari penatalaksanaan kasus ini?",
      "Langkah perbaikan apa yang akan Anda lakukan untuk kasus serupa?",
    ],
  },
];

function buildCaseTabs(caseData: CaseWithRelations): CaseTab[] {
  const scaffoldingPrompts = caseData.scaffoldingSteps
    .filter((step) => !step.timelineDayId && step.prompt?.trim())
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((step) => step.prompt.trim());

  let cursor = 0;

  return TAB_BLUEPRINT.map((blueprint) => {
    const quota = blueprint.promptQuota ?? 2;
    const slice = scaffoldingPrompts.slice(cursor, cursor + quota);
    if (slice.length) {
      cursor += slice.length;
    }

    const labels = slice.length ? slice : blueprint.fallbackPrompts;
    const summary = getSummaryText(caseData, blueprint.summaryField);

    return {
      id: blueprint.id,
      title: blueprint.title,
      summary,
      prompts: labels.map((label, idx) => ({
        id: `case-${caseData.id}-${blueprint.id}-${idx}`,
        label,
      })),
    };
  });
}

function getSummaryText(
  caseData: CaseWithRelations,
  field: keyof CaseWithRelations | "synopsis"
) {
  if (field === "synopsis") {
    return caseData.synopsis;
  }
  const value = caseData[field];
  return typeof value === "string" && value.trim().length > 0
    ? value
    : caseData.synopsis;
}
