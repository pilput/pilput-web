"use client";

import { useState } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";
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
import { getToken } from "@/utils/Auth";
import { apiClient, isHttpError } from "@/utils/fetch";
import { addUserSchema, type AddUserFormData } from "@/lib/validation";

interface AddUserDialogProps {
  onCreated: () => void;
  onAuthError: (error: unknown) => boolean;
}

function FieldMessage({ id, error }: { id: string; error?: FieldError }) {
  if (!error) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {error.message}
    </p>
  );
}

export function AddUserDialog({ onCreated, onAuthError }: AddUserDialogProps) {
  const [open, setOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const form = useForm<AddUserFormData>({
    resolver: zodResolver(addUserSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      first_name: "",
      last_name: "",
    },
  });
  const { errors } = form.formState;

  function close() {
    setOpen(false);
    form.reset();
  }

  async function submit(data: AddUserFormData) {
    setIsCreating(true);
    const toastId = toast.loading("Creating user...");
    try {
      const response = await apiClient.post(
        "/api/users",
        {
          username: data.username,
          email: data.email,
          password: data.password,
          first_name: data.first_name,
          last_name: data.last_name,
        },
        { headers: { Authorization: `Bearer ${getToken()}` } },
      );
      const result = response.data as { success?: boolean; message?: string };
      if (result.success !== false) {
        toast.success("User created successfully", { id: toastId });
        close();
        onCreated();
      } else {
        toast.error(result.message ?? "Failed to create user", { id: toastId });
      }
    } catch (error) {
      if (onAuthError(error)) {
        toast.dismiss(toastId);
        return;
      }
      const msg = isHttpError(error)
        ? ((error.response?.data as { message?: string })?.message ?? "Failed to create user")
        : "Failed to create user";
      toast.error(msg, { id: toastId });
    } finally {
      setIsCreating(false);
    }
  }

  const field = (name: keyof AddUserFormData) => ({
    id: `add-user-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `add-user-${name}-error` : undefined,
    ...form.register(name),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isCreating) return;
        if (next) setOpen(true);
        else close();
      }}
    >
      <DialogTrigger
        render={
          <Button className="h-10 w-full cursor-pointer sm:w-auto">
            <UserPlus className="size-4" aria-hidden />
            Add user
          </Button>
        }
      />
      <DialogContent className="max-h-[90vh] max-w-[95vw] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add new user</DialogTitle>
          <DialogDescription>Create a new account with username, email, and password.</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="add-user-first_name">First name</Label>
              <Input {...field("first_name")} autoComplete="given-name" placeholder="Jane" />
              <FieldMessage id="add-user-first_name-error" error={errors.first_name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-user-last_name">Last name</Label>
              <Input {...field("last_name")} autoComplete="family-name" placeholder="Doe" />
              <FieldMessage id="add-user-last_name-error" error={errors.last_name} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="add-user-username">Username</Label>
            <Input {...field("username")} autoComplete="off" placeholder="janedoe" />
            <FieldMessage id="add-user-username-error" error={errors.username} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="add-user-email">Email</Label>
            <Input {...field("email")} type="email" autoComplete="off" placeholder="jane@example.com" />
            <FieldMessage id="add-user-email-error" error={errors.email} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="add-user-password">Password</Label>
            <Input {...field("password")} type="password" autoComplete="new-password" />
            <FieldMessage id="add-user-password-error" error={errors.password} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="add-user-confirmPassword">Confirm password</Label>
            <Input {...field("confirmPassword")} type="password" autoComplete="new-password" />
            <FieldMessage id="add-user-confirmPassword-error" error={errors.confirmPassword} />
          </div>
          <DialogFooter className="pt-2">
            <Button variant="outline" type="button" onClick={close} disabled={isCreating} className="cursor-pointer">
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating} className="cursor-pointer">
              {isCreating && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {isCreating ? "Creating..." : "Create user"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
