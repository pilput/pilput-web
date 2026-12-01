"use client";

import { useEffect } from "react";
import { recordPostView } from "@/utils/fetch";

interface ViewRecorderProps {
  postId: string;
}

/** Records one view of `postId` when mounted, for any reader. */
const ViewRecorder = ({ postId }: ViewRecorderProps) => {
  useEffect(() => {
    // View counting must never disrupt reading: failures are only logged.
    recordPostView(postId).catch((error) => {
      console.error("Failed to record view:", error);
    });
  }, [postId]);

  return null;
};

export default ViewRecorder;
