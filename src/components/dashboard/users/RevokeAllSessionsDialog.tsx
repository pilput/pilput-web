"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearTokens, getToken } from "@/utils/Auth";
import { apiClient, isHttpError } from "@/utils/fetch";

const REVOKE_ALL_PHRASE = "REVOKE ALL";

export function RevokeAllSessionsDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [isRevoking, setIsRevoking] = useState(false);

  async function revokeAll() {
    setIsRevoking(true);
    const toastId = toast.loading("Revoking every session...");
    try {
      const { data } = await apiClient.post<{ data?: { revoked_sessions?: number } }>(
        "/api/auth/sessions/revoke-all",
        { confirm: true },
        { headers: { Authorization: `Bearer ${getToken()}` } },
      );
      const count = data?.data?.revoked_sessions ?? 0;
      toast.success(`${count} sessions revoked across all users`, { id: toastId });
      // This revoked our own refresh token too, so there is no session left to keep this page on.
      clearTokens();
      router.push("/login");
    } catch (error) {
      const msg = isHttpError(error)
        ? ((error.response?.data as { message?: string })?.message ?? "Failed to revoke sessions")
        : "Failed to revoke sessions";
      toast.error(msg, { id: toastId });
      setIsRevoking(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isRevoking) return;
        if (next) setConfirmation("");
        setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="outline"
            className="h-10 w-full cursor-pointer border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
          >
            <ShieldAlert className="size-4" aria-hidden />
            Revoke all sessions
          </Button>
        }
      />
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <ShieldAlert className="size-5" aria-hidden />
            Revoke every session
          </DialogTitle>
          <DialogDescription>
            This signs out every user on the platform — including you. Use it when a token leak is suspected
            but you do not know how far it spread.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            Access tokens already issued stay valid until they expire, so API access can continue for up to
            15 minutes. Everyone will have to log in again afterwards.
          </p>
          <div className="space-y-2">
            <Label htmlFor="revoke-all-confirm">
              Type <span className="font-mono font-semibold">{REVOKE_ALL_PHRASE}</span> to confirm
            </Label>
            <Input
              id="revoke-all-confirm"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder={REVOKE_ALL_PHRASE}
              autoComplete="off"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isRevoking}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={revokeAll}
            disabled={isRevoking || confirmation !== REVOKE_ALL_PHRASE}
            className="cursor-pointer"
          >
            {isRevoking && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {isRevoking ? "Revoking..." : "Revoke all sessions"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
