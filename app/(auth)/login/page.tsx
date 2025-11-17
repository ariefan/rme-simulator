"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signUp } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { AlertCircle, Loader2 } from "lucide-react";

const exampleAccounts = [
  { role: "Admin", email: "admin@example.com" },
  { role: "Student", email: "student@example.com" },
  { role: "Lecturer", email: "lecturer@example.com" },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form state
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await signIn.email({
        email: loginEmail,
        password: loginPassword,
      });

      toast.success("Berhasil masuk.");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error("Gagal masuk. Periksa email dan kata sandi.");
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (registerPassword !== confirmPassword) {
      toast.error("Konfirmasi kata sandi tidak sama.");
      return;
    }

    if (registerPassword.length < 8) {
      toast.error("Kata sandi minimal 8 karakter.");
      return;
    }

    setIsLoading(true);

    try {
      await signUp.email({
        email: registerEmail,
        password: registerPassword,
        name: registerName,
      });

      toast.success("Akun berhasil dibuat! Mengarahkan ke dasbor...");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error("Pendaftaran gagal. Email mungkin sudah digunakan.");
      console.error("Registration error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            RME Simulator
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Platform simulasi kasus klinis untuk koas dan mahasiswa kedokteran
          </p>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "login" | "register")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Masuk</TabsTrigger>
            <TabsTrigger value="register">Daftar</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card>
              <CardHeader>
                <CardTitle>Selamat datang kembali</CardTitle>
                <CardDescription>
                  Masukkan email dan kata sandi untuk mengakses akun
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleLogin}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="nama@contoh.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Kata Sandi</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="Masukkan kata sandi"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </CardContent>
                <CardFooter className="mt-4">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Memproses...
                      </>
                    ) : (
                      "Masuk"
                    )}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card>
              <CardHeader>
                <CardTitle>Buat akun baru</CardTitle>
                <CardDescription>
                  Isi data di bawah ini untuk mulai belajar
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleRegister}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Nama Lengkap</Label>
                    <Input
                      id="register-name"
                      type="text"
                      placeholder="Nama lengkap"
                      value={registerName}
                      onChange={(e) => setRegisterName(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="nama@contoh.com"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Kata Sandi</Label>
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="Minimal 8 karakter"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      minLength={8}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Konfirmasi Kata Sandi</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      placeholder="Ulangi kata sandi"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      minLength={8}
                    />
                  </div>
                  {registerPassword &&
                    confirmPassword &&
                    registerPassword !== confirmPassword && (
                      <div className="flex items-center gap-2 text-sm text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        <span>Kata sandi belum sama</span>
                      </div>
                    )}
                </CardContent>
                <CardFooter className="mt-4">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || registerPassword !== confirmPassword}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Membuat akun...
                      </>
                    ) : (
                      "Daftar"
                    )}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>
        </Tabs>
        <Card className="mt-4 border-dashed">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Contoh akun siap pakai</CardTitle>
            <CardDescription>
              Gunakan akun berikut untuk mencoba aplikasi
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="rounded-lg border bg-muted/40 p-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">Kata sandi</span>
                <span className="font-mono">Password123!</span>
              </div>
            </div>
            {exampleAccounts.map((account) => (
              <div
                key={account.role}
                className="flex items-center justify-between rounded-lg border border-dashed bg-card px-2 py-1 text-xs"
              >
                <span className="font-semibold">{account.role}</span>
                <span className="font-mono">{account.email}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
