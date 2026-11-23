"use client";

import { AlertTriangle, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export type DeleteRequestStatus = "idle" | "pending" | "sent";

interface DangerZoneTabProps {
  email?: string;
  status: DeleteRequestStatus;
  error: string | null;
  onDeleteAccount: () => void;
}

export default function DangerZoneTab({ email, status, error, onDeleteAccount }: DangerZoneTabProps) {
  const isPending = status === "pending";
  const isSent = status === "sent";

  return (
    <Card className="bg-card border border-red-200/50 dark:border-red-800/50">
      <CardHeader>
        <CardTitle className="text-xl text-red-600 dark:text-red-400">Danger Zone</CardTitle>
        <CardDescription className="text-muted-foreground">
          Irreversible and destructive actions for your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-red-200 dark:border-red-800 p-4 bg-red-50 dark:bg-red-950/20">
          <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">
            Delete Account
          </h3>
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">
            Permanently delete your account and all associated data. To protect your account, we&apos;ll
            email you a confirmation link first — nothing is deleted until you open it.
          </p>

          {isSent && (
            <div
              className="mb-4 flex gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
              role="status"
            >
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                We sent a confirmation link to{" "}
                <span className="font-semibold">{email || "your email address"}</span>. Open it within 30
                minutes to delete your account.
              </p>
            </div>
          )}

          {error && !isPending && (
            <p className="mb-4 text-sm font-medium text-red-700 dark:text-red-300" role="alert">
              {error}
            </p>
          )}

          <Button
            variant="destructive"
            onClick={onDeleteAccount}
            disabled={isPending}
            className="bg-red-600 hover:bg-red-700"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Sending link...
              </>
            ) : isSent ? (
              "Resend confirmation email"
            ) : (
              "Delete Account"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
