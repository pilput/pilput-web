import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { GuildFormData } from "@/lib/validation";
import { useGuildChatStore } from "@/stores/guild-chat-store";
import { createGuild, guildErrorMessage } from "@/utils/guilds";
import { toastSpamRejection } from "@/utils/spam";

/**
 * State and submit handler for the create-guild dialog: creates the guild,
 * refreshes the sidebar, and opens the new guild.
 */
export function useCreateGuild({ onCreatedWithoutGuild }: { onCreatedWithoutGuild?: () => void } = {}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (data: GuildFormData) => {
    setSaving(true);
    try {
      const guild = await createGuild({
        name: data.name.trim(),
        ...(data.slug ? { slug: data.slug.trim() } : {}),
        ...(data.description ? { description: data.description.trim() } : {}),
        ...(data.avatar_url ? { avatar_url: data.avatar_url.trim() } : {}),
        is_public: data.is_public,
      });
      toast.success("Guild created");
      setOpen(false);
      void useGuildChatStore.getState().loadMyGuilds();
      if (guild) {
        router.push(`/guilds/${guild.slug}`);
        return;
      }
      onCreatedWithoutGuild?.();
    } catch (error) {
      if (!toastSpamRejection(error)) {
        toast.error(guildErrorMessage(error, "Could not create the guild."));
      }
    } finally {
      setSaving(false);
    }
  };

  return { open, setOpen, saving, onSubmit };
}
