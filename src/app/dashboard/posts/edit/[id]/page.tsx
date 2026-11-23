"use client";

import { useParams, useRouter } from "next/navigation";
import { updatePostStore } from "@/stores/updatePostStore";
import { getToken } from "@/utils/Auth";
import { apiClient } from "@/utils/fetch";
import { toastSpamRejection } from "@/utils/spam";
import { getProfilePicture } from "@/utils/getImage";
import { convertToSlug } from "@/utils/slug";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { hasTooManyLinks, MAX_POST_LINKS } from "@/lib/post-links";
import { authStore } from "@/stores/userStore";
import {
  PostEditorShell,
  PostEditorSkeleton,
} from "@/components/dashboard/posts/PostEditorShell";

export default function PostEdit() {
  const authData = authStore((state) => state.data);
  const username = authData.username;
  const params = useParams();
  const id = params?.id as string | undefined;
  const [errorTitle, setErrorTitle] = useState("");
  const [errorImage, setErrorImage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const token = getToken();
  const router = useRouter();

  const {
    post,
    loading,
    isUpdating,
    updateTitle,
    updateBody,
    updatePhotoUrl,
    updateSlug,
    addTag,
    removeTagAt,
    updatePostId,
    fetchPostById,
    updatePost,
  } = updatePostStore();

  useEffect(() => {
    if (id) {
      updatePostId(id.toString());
      fetchPostById(id);
    }
  }, [id, updatePostId, fetchPostById]);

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
        }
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

  async function updateHandler(published: boolean) {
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

    const toastId = toast.loading(published ? "Publishing post..." : "Saving draft...");
    const result = await updatePost(published);

    if (result.ok) {
      setErrorTitle("");
      setErrorImage("");
      toast.success(
        published ? "Post published successfully!" : "Draft saved successfully!",
        { id: toastId }
      );
      setTimeout(() => {
        router.push("/dashboard/posts");
      }, 1000);
    } else if (!toastSpamRejection(result.error, toastId)) {
      toast.error(
        published
          ? "Failed to publish post. Please try again."
          : "Failed to save draft. Please try again.",
        { id: toastId }
      );
    }
  }

  if (loading) {
    return <PostEditorSkeleton />;
  }

  const authorName = [authData.first_name, authData.last_name].filter(Boolean).join(" ") || authData.username;

  return (
    <PostEditorShell
      mode="edit"
      post={post}
      published={Boolean(post.published)}
      author={{ username, name: authorName, image: getProfilePicture(authData.image) }}
      errorTitle={errorTitle}
      errorImage={errorImage}
      isUploading={isUploading}
      isSaving={isUpdating}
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
      onSave={updateHandler}
    />
  );
}
