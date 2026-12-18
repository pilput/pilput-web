"use client";

import * as React from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, User as UserIcon, Shield, AlertTriangle, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getToken } from "@/utils/Auth";
import { apiClient, isHttpError } from "@/utils/fetch";
import { ErrorHandlerAPI } from "@/utils/ErrorHandler";
import { ErrorBoundary } from "@/components/error/ErrorBoundary";
import Navigation from "@/components/header/Navbar";
import Footer from "@/components/footer/Footer";
import ProfileTab from "@/components/account/ProfileTab";
import SecurityTab from "@/components/account/SecurityTab";
import DangerZoneTab, { type DeleteRequestStatus } from "@/components/account/DangerZoneTab";
import { User } from "@/types/user";
import type { PasswordUpdateFormData } from "@/lib/validation";
import { toast } from "sonner";

function getDeleteRequestErrorMessage(error: unknown): string {
  if (!isHttpError(error)) {
    return "Network error. Please check your connection and try again.";
  }
  const message = (error.response.data as { message?: string } | undefined)?.message;
  switch (error.response.status) {
    case 429:
      return message || "Too many requests. Please wait a few minutes before trying again.";
    case 503:
      return message || "We couldn't send the confirmation email right now. Please try again later.";
    default:
      return message || "Failed to send the confirmation email. Please try again.";
  }
}

export default function AccountPage() {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [profileLoading, setProfileLoading] = React.useState(false);
  const [passwordLoading, setPasswordLoading] = React.useState(false);
  const [deleteRequestStatus, setDeleteRequestStatus] =
    React.useState<DeleteRequestStatus>("idle");
  const [deleteRequestError, setDeleteRequestError] = React.useState<string | null>(null);

  const router = useRouter();
  const token = getToken();

  const fetchUserProfile = React.useCallback(async () => {
    try {
      const response = await apiClient.get("/api/auth/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(response.data.data);
    } catch (error) {
      ErrorHandlerAPI(error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      router.push("/login");
      return;
    }
    Promise.resolve().then(() => {
      fetchUserProfile();
    });
  }, [token, router, fetchUserProfile]);

  const handleProfileUpdate = async (data: { username: string; first_name: string; last_name: string }) => {
    setProfileLoading(true);
    try {
      const response = await apiClient.put("/api/auth/profile", data, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(response.data.data);
      toast.success("Profile updated successfully!");
    } catch (error) {
      ErrorHandlerAPI(error);
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordUpdate = async (data: PasswordUpdateFormData): Promise<boolean> => {
    setPasswordLoading(true);
    try {
      await apiClient.patch(
        "/api/auth/password",
        {
          current_password: data.old_password,
          new_password: data.new_password,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      toast.success("Password updated successfully!");
      return true;
    } catch (error) {
      ErrorHandlerAPI(error);
      return false;
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteRequestStatus === "pending") {
      return;
    }

    if (
      deleteRequestStatus !== "sent" &&
      !confirm(
        "Are you sure you want to delete your account? We will email you a confirmation link — your account is only deleted after you open it.",
      )
    ) {
      return;
    }

    setDeleteRequestStatus("pending");
    setDeleteRequestError(null);
    try {
      await apiClient.post("/api/auth/account/delete-request", undefined, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDeleteRequestStatus("sent");
      toast.success("Confirmation link sent. Check your email.");
    } catch (error) {
      setDeleteRequestStatus("idle");
      if (isHttpError(error) && error.response.status === 401) {
        // Expired session: the shared handler clears tokens and redirects to login.
        ErrorHandlerAPI(error);
        return;
      }
      const message = getDeleteRequestErrorMessage(error);
      setDeleteRequestError(message);
      toast.error(message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Navigation />
      <main className="relative min-h-screen py-12 sm:py-16 lg:py-20">
        {/* Standard background pattern */}
        <div className="absolute inset-0 bg-background pointer-events-none" />
        <div className="absolute inset-0 bg-grid-slate-100/[0.04] dark:bg-grid-slate-700/[0.06] bg-size-[36px_36px] pointer-events-none" />

        {/* Main Content */}
        <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto">
            <div className="mb-10">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-6"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Link>
              <h1 className="text-3xl font-bold tracking-tight">
                Account Settings
              </h1>
              <p className="text-muted-foreground mt-2">
                Manage your account settings and preferences.
              </p>
            </div>

            <Tabs defaultValue="profile" className="w-full">
              <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-10">
                <TabsList className="flex flex-col items-stretch bg-muted/50 p-2 space-y-2 w-full rounded-lg border h-fit">
                  <TabsTrigger
                    value="profile"
                    className="w-full justify-start gap-3 text-sm font-medium px-4 py-3 rounded-md data-active:bg-background data-active:text-foreground data-active:shadow-xs hover:bg-muted/80 transition-all"
                  >
                    <UserIcon className="h-4 w-4" />
                    Profile
                  </TabsTrigger>
                  <TabsTrigger
                    value="security"
                    className="w-full justify-start gap-3 text-sm font-medium px-4 py-3 rounded-md data-active:bg-background data-active:text-foreground data-active:shadow-xs hover:bg-muted/80 transition-all"
                  >
                    <Shield className="h-4 w-4" />
                    Security
                  </TabsTrigger>
                  <TabsTrigger
                    value="danger"
                    className="w-full justify-start gap-3 text-sm font-medium px-4 py-3 rounded-md data-active:bg-destructive data-active:text-destructive-foreground data-active:shadow-xs hover:bg-destructive/10 hover:text-destructive transition-all"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    Danger Zone
                  </TabsTrigger>
                </TabsList>

                <div className="pt-1">
                  <TabsContent value="profile" className="mt-0">
                    <ProfileTab
                      user={user}
                      onSubmit={handleProfileUpdate}
                      loading={profileLoading}
                      onProfileUpdate={fetchUserProfile}
                    />
                  </TabsContent>

                  <TabsContent value="security" className="mt-0">
                    <SecurityTab
                      onSubmit={handlePasswordUpdate}
                      loading={passwordLoading}
                    />
                  </TabsContent>

                  <TabsContent value="danger" className="mt-0">
                    <DangerZoneTab
                      email={user?.email}
                      status={deleteRequestStatus}
                      error={deleteRequestError}
                      onDeleteAccount={handleDeleteAccount}
                    />
                  </TabsContent>
                </div>
              </div>
            </Tabs>
          </div>
        </div>
      </main>
      <Footer />
    </ErrorBoundary>
  );
}
