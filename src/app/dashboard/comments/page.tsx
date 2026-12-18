import { Suspense } from "react";
import { CommentsManager } from "@/components/dashboard/comments/CommentsManager";

export default function DashboardCommentsPage() {
  return (
    <Suspense fallback={<div className="w-full animate-pulse" />}>
      <CommentsManager />
    </Suspense>
  );
}
