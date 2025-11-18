"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { BookOpen, FileText, Loader2, Clock } from "lucide-react";
import { toast } from "sonner";
import { AppSecondNav } from "@/components/app-shell/app-second-nav";
import { AppHeader } from "@/components/app-shell/app-header";
import { Badge } from "@/components/ui/badge";

type DashboardStats = {
  completedCases: number;
  inProgressCases: number;
  totalCases: number;
  averageScore: number | null;
};

type InProgressCase = {
  id: number;
  title: string;
  setting: string;
  department: string;
  progress: number;
  currentStep: number;
  updatedAt: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [inProgressCases, setInProgressCases] = useState<InProgressCase[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    }
  }, [session, isPending, router]);

  useEffect(() => {
    if (!session) return;

    let isMounted = true;
    setIsLoadingData(true);

    fetch("/api/dashboard")
      .then(async (response) => {
        if (!isMounted) return;
        if (!response.ok) {
          throw new Error("Failed to fetch dashboard data");
        }

        const data = await response.json();
        setStats(data.stats);
        setInProgressCases(data.inProgressCases);
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error("Failed to load dashboard data:", error);
        toast.error("Gagal memuat data dashboard");
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingData(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [session]);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      toast.success("Berhasil keluar");
      router.push("/login");
      router.refresh();
    } catch (error) {
      toast.error("Gagal keluar. Silakan coba lagi.");
      console.error("Logout error:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const firstName = useMemo(() => {
    if (!session.user?.name) return "Koas";
    return session.user.name.split(" ")[0];
  }, [session.user?.name]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <AppHeader />
      <AppSecondNav />

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
              Selamat datang kembali, {firstName}!
            </h2>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Jelajahi simulasi kasus klinis dan lanjutkan pembelajaranmu.
            </p>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            {isLoggingOut ? "Keluar..." : "Keluar"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left column */}
          <div className="lg:col-span-2">
            {/* Lanjutkan Kasus */}
            <div>
              <h3 className="mb-4 text-xl font-semibold text-gray-900 dark:text-white">
                Lanjutkan Kasus
              </h3>
              {isLoadingData ? (
                <Card>
                  <CardContent className="flex min-h-[200px] items-center justify-center">
                    <div className="text-center">
                      <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Memuat kasus...
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : inProgressCases.length === 0 ? (
                <Card>
                  <CardContent className="flex min-h-[200px] items-center justify-center">
                    <div className="text-center">
                      <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                      <p className="text-lg font-medium text-gray-900 dark:text-white">
                        Belum ada kasus yang dikerjakan
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Mulai kerjakan sebuah kasus, dan progresmu akan muncul
                        di sini.
                      </p>
                      <Button
                        asChild
                        variant="link"
                        className="mt-1 text-primary"
                      >
                        <Link href="/cases">Lihat semua kasus</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {inProgressCases.map((caseItem) => (
                    <Card
                      key={caseItem.id}
                      className="hover:border-primary transition-colors"
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-lg">
                              {caseItem.title}
                            </CardTitle>
                            <CardDescription className="mt-1">
                              {caseItem.setting} • {caseItem.department}
                            </CardDescription>
                          </div>
                          <Badge variant="outline" className="ml-2">
                            <Clock className="mr-1 h-3 w-3" />
                            Tab {caseItem.currentStep}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              Progress
                            </span>
                            <span className="font-semibold">
                              {caseItem.progress}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${caseItem.progress}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between pt-2">
                            <p className="text-xs text-muted-foreground">
                              Terakhir dikerjakan:{" "}
                              {new Date(caseItem.updatedAt).toLocaleDateString(
                                "id-ID",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </p>
                            <Button asChild size="sm">
                              <Link href="/cases">Lanjutkan</Link>
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/cases">Lihat semua kasus</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
              Statistik Cepat
            </h3>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Kasus Selesai
                </CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoadingData ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm text-muted-foreground">
                      Loading...
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="text-2xl font-bold">
                      {stats?.completedCases ?? 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      dari total {stats?.totalCases ?? 0} kasus
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Sedang Dikerjakan
                </CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoadingData ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm text-muted-foreground">
                      Loading...
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="text-2xl font-bold">
                      {stats?.inProgressCases ?? 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {stats?.inProgressCases === 0
                        ? "Belum ada kasus yang dikerjakan"
                        : "Lanjutkan kasus terakhir yang kamu buka"}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Skor Rata-rata
                </CardTitle>
                <svg
                  className="h-4 w-4 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  />
                </svg>
              </CardHeader>
              <CardContent>
                {isLoadingData ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm text-muted-foreground">
                      Loading...
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="text-2xl font-bold">
                      {stats?.averageScore !== null && stats?.averageScore !== undefined
                        ? stats.averageScore.toFixed(1)
                        : "-"}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {stats?.averageScore !== null && stats?.averageScore !== undefined
                        ? "Rata-rata skor kuis"
                        : "Selesaikan evaluasi untuk melihat nilainya"}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
