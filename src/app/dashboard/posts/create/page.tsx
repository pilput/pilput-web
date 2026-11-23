"use client";

import { useCreatePostStore } from "@/stores/create-post-store";
import { getToken } from "@/utils/Auth";
import { apiClient, isHttpError } from "@/utils/fetch";
import { toastSpamRejection } from "@/utils/spam";
import { getProfilePicture } from "@/utils/getImage";
import { convertToSlug } from "@/utils/slug";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { hasTooManyLinks, MAX_POST_LINKS } from "@/lib/post-links";
import { authStore } from "@/stores/userStore";
import { PostEditorShell } from "@/components/dashboard/posts/PostEditorShell";
import { useRouter } from "next/navigation";

const noopSubscribe = () => () => {};

function todayLabel() {
  return new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function PostCreate() {
  const authData = authStore((state) => state.data);
  const username = authData.username;
  const [errorTitle, setErrorTitle] = useState("");
  const [errorImage, setErrorImage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const token = getToken();
  const router = useRouter();
  // Local date only exists in the browser; render nothing on the server.
  const dateLabel = useSyncExternalStore(noopSubscribe, todayLabel, () => "");

  const {
    post,
    updateTitle,
    updateBody,
    updatePhotoUrl,
    updateSlug,
    addTag,
    removeTagAt,
  } = useCreatePostStore();

  const update = (data: string) => {
    updateBody(data);
  };

  const uploadFile = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await apiClient.post(
        "/api/posts/image",
        formData,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      const photoUrl = response.data.data.path;
      updatePhotoUrl(photoUrl);
      setErrorImage("");
      toast.success("Image uploaded successfully!");
    } catch (error) {
      console.error("Error uploading file:", error);
      setErrorImage("Failed to upload image. Please try again.");
      toast.error("Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddTag = (name: string) => {
    const result = addTag(name);
    if (result.ok) return true;
    if (result.reason === "duplicate") {
      toast.error("Tag already added");
    } else if (result.reason === "limit") {
      toast.error("You can add up to 5 tags");
    }
    return false;
  };

  async function submitHandler(published: boolean) {
    // Validation
    if (!post.title.trim()) {
      setErrorTitle("Title is required");
      toast.error("Title is required");
      return;
    }

    if (!post.body.trim() || post.body === "<p></p>") {
      toast.error("Content is required");
      return;
    }

    if (hasTooManyLinks(post.body)) {
      toast.error(`Content can contain at most ${MAX_POST_LINKS} links`);
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(published ? "Publishing post..." : "Saving draft...");

    try {
      const payload = {
        ...post,
        published,
      };
      await apiClient.post("/api/posts", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setErrorTitle("");
      setErrorImage("");
      toast.success(
        published ? "Post published successfully!" : "Draft saved successfully!",
        { id: toastId }
      );

      setTimeout(() => {
        router.push("/dashboard/posts");
      }, 1000);
    } catch (error) {
      if (isHttpError(error)) {
        console.error("Submit error:", error.message);
        if (toastSpamRejection(error, toastId)) {
          return;
        }
        if (error.response?.status === 422) {
          toast.error("Validation error. Please check your inputs.", {
            id: toastId,
          });
        } else {
          toast.error(
            published
              ? "Failed to publish post. Please try again."
              : "Failed to save draft. Please try again.",
            { id: toastId }
          );
        }
      } else {
        toast.error(
          published
            ? "Failed to publish post. Please try again."
            : "Failed to save draft. Please try again.",
          { id: toastId }
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const authorName = [authData.first_name, authData.last_name].filter(Boolean).join(" ") || authData.username;

  return (
    <PostEditorShell
      mode="create"
      post={post}
      published={false}
      author={{ username, name: authorName, image: getProfilePicture(authData.image) }}
      dateLabel={dateLabel || undefined}
      errorTitle={errorTitle}
      errorImage={errorImage}
      isUploading={isUploading}
      isSaving={isSubmitting}
      onTitleChange={(title) => {
        updateTitle(title);
        updateSlug(convertToSlug(title));
        setErrorTitle("");
      }}
      onSlugChange={updateSlug}
      onBodyChange={update}
      onUploadFile={uploadFile}
      onRemoveImage={() => updatePhotoUrl("")}
      onAddTag={handleAddTag}
      onRemoveTag={removeTagAt}
      onSave={submitHandler}
    />
  );
}
