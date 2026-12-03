"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useIsLoggedIn } from "@/hooks/useIsLoggedIn";

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoggedIn, ready } = useIsLoggedIn();
  // Redirect once: during the navigation the pathname already reads /login,
  // which would otherwise produce `?redirect=/login`.
  const redirected = useRef(false);

  useEffect(() => {
    if (ready && !isLoggedIn && !redirected.current) {
      redirected.current = true;
      const redirectParam = encodeURIComponent(pathname);
      router.replace(`/login?redirect=${redirectParam}`);
    }
  }, [pathname, router, isLoggedIn, ready]);

  if (!ready || !isLoggedIn) {
    return null;
  }

  return <>{children}</>;
}
