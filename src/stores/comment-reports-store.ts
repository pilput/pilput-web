import { create } from "zustand";
import { fetchPendingReportedCount } from "@/lib/comments-api";

interface CommentReportsState {
  /** Comments with open reports on the caller's posts (sidebar badge). */
  pending: number;
  refresh: () => Promise<void>;
}

export const commentReportsStore = create<CommentReportsState>((set) => ({
  pending: 0,
  refresh: async () => {
    try {
      set({ pending: await fetchPendingReportedCount() });
    } catch {
      // The badge is a hint; keep the last value on errors.
    }
  },
}));
