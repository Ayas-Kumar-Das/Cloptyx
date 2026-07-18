"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { LoadingScreen } from "@/components/states/LoadingScreen";

export default function HomePage() {
  const { status } = useSession();
  const router = useRouter();
  useEffect(() => { if (status === "authenticated") router.replace("/dashboard/overview"); }, [router, status]);
  if (status === "loading" || status === "authenticated") return <LoadingScreen fullScreen />;
  return <LoginScreen />;
}
