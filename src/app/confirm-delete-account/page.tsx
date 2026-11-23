"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, CheckCircle, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiClient, isHttpError } from "@/utils/fetch";
import { clearTokens } from "@/utils/Auth";
import { authStore } from "@/stores/userStore";
import { ErrorBoundary } from "@/components/error/ErrorBoundary";

interface DeleteConfirmResponse {
  success: boolean;
  message: string;
}

type ConfirmState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "success" }
  | { status: "error"; message: string; canRequestNew: boolean };

function describeError(error: unknown): { message: string; canRequestNew: boolean } {
  if (!isHttpError(error)) {
    return {
      message: "No response from server. Please check your connection and try again.",
      canRequestNew: false,
    };
  }
  const message = (error.response?.data as { message?: string } | undefined)?.message;
  switch (error.response?.status) {
    case 400:
    case 422:
      // Invalid / already used / expired link: the user needs a fresh one.
      return { message: message || "This deletion link is invalid.", canRequestNew: true };
    case 429:
      return {
        message: message || "Too many attempts. Please wait a few minutes and try again.",
        canRequestNew: false,
      };
    default:
      return {
        message: message || "Something went wrong. Please try again later.",
        canRequestNew: false,
      };
  }
}

function ConfirmDeleteAccountCard() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();
  const [state, setState] = useState<ConfirmState>({ status: "idle" });

  // Only on an explicit click — never on load, since email link scanners prefetch URLs.
  const handleConfirm = async () => {
    if (!token || state.status === "pending") {
      return;
    }
    setState({ status: "pending" });
    try {
      const { data } = await apiClient.post<DeleteConfirmResponse>(
        "/api/auth/account/delete-confirm",
        { token },
      );
      if (!data?.success) {
        throw new Error(data?.message || "Failed to delete account");
      }

      // The backend revoked every refresh token; drop the local session too.
      clearTokens();
      authStore.getState().reset();
      setState({ status: "success" });
      toast.success("Your account has been deleted.");
      router.refresh();
    } catch (error) {
      const described =
        error instanceof Error && !isHttpError(error)
          ? { message: error.message, canRequestNew: false }
          : describeError(error);
      console.error("Delete account confirmation error:", error);
      setState({ status: "error", ...described });
      toast.error(described.message, { duration: 5000 });
    }
  };

  if (!token) {
    return (
      <Card className="relative z-10 w-full max-w-md border-border/70 bg-card">
        <CardHeader className="space-y-2 pb-5 text-center">
          <CardTitle className="text-2xl font-bold tracking-tight">Invalid Link</CardTitle>
          <CardDescription>This account deletion link is invalid or incomplete.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <p className="text-sm text-muted-foreground text-center">
            You can request a new link from your account settings.
          </p>
          <Button className="w-full" nativeButton={false} render={<Link href="/account" />}>
            Go to account settings
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (state.status === "success") {
    return (
      <Card className="relative z-10 w-full max-w-md border-border/70 bg-card">
        <CardHeader className="space-y-2 pb-5 text-center">
          <CardTitle className="text-2xl font-bold tracking-tight">Account deleted</CardTitle>
          <CardDescription>Your account has been deleted.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <CheckCircle className="h-7 w-7 text-emerald-600 dark:text-emerald-300" />
          </div>
          <p className="text-sm text-muted-foreground text-center">
            You have been signed out on all devices. Thanks for being part of pilput.
          </p>
          <Button className="w-full mt-2" nativeButton={false} render={<Link href="/" />}>
            Back to home
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isPending = state.status === "pending";

  return (
    <Card className="relative z-10 w-full max-w-md border-red-200/70 bg-card dark:border-red-800/60">
      <CardHeader className="space-y-2 pb-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-md border border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/30">
          <AlertTriangle className="h-7 w-7 text-red-600 dark:text-red-300" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">Delete your account?</CardTitle>
        <CardDescription>
          This will delete your account and sign you out on every device. This action cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {state.status === "error" && (
          <div
            className="flex gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
            role="alert"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{state.message}</p>
              {state.canRequestNew && (
                <p>
                  <Link href="/account" className="underline underline-offset-4 hover:text-red-800 dark:hover:text-red-200">
                    Request a new link from your account settings
                  </Link>
                </p>
              )}
            </div>
          </div>
        )}

        <Button
          variant="destructive"
          className="w-full bg-red-600 hover:bg-red-700"
          onClick={handleConfirm}
          disabled={isPending}
          aria-describedby={isPending ? "delete-status" : undefined}
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Deleting...
            </>
          ) : (
            "Delete my account"
          )}
        </Button>
        {isPending && (
          <div id="delete-status" className="sr-only">
            Deleting your account, please wait
          </div>
        )}
        <Button variant="outline" className="w-full" nativeButton={false} render={<Link href="/" />}>
          Cancel, keep my account
        </Button>
      </CardContent>
    </Card>
  );
}

export default function ConfirmDeleteAccountPage() {
  return (
    <ErrorBoundary>
      <main
        className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-4"
        role="main"
      >
        <div className="absolute inset-x-0 top-0 h-72 bg-linear-to-b from-muted/70 to-transparent dark:from-muted/25" />
        <div className="absolute inset-y-0 right-0 hidden w-1/2 border-l border-border/60 bg-muted/25 lg:block" />
        <Link
          className="fixed left-4 top-4 z-10 flex items-center gap-2 rounded-md border border-border/70 bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent/70 focus:outline-none focus:ring-2 focus:ring-ring sm:left-6 sm:top-6"
          href="/"
          aria-label="Back to home page"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to home</span>
        </Link>

        <Suspense
          fallback={
            <Card className="relative z-10 w-full max-w-md border-border/70 bg-card p-8">
              <div className="flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            </Card>
          }
        >
          <ConfirmDeleteAccountCard />
        </Suspense>
      </main>
    </ErrorBoundary>
  );
}
