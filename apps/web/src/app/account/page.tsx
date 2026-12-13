"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

export default function AccountPage() {
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/signup");
    }
  }, [isPending, session, router]);

  async function handleLogout() {
    const { error } = await authClient.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  if (isPending || !session?.user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-carbon-black text-porcelain">
        <p className="text-sm">LOADING ACCOUNT...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-carbon-black px-6 text-porcelain">
      <div className="w-full max-w-md text-center">
        <h1 className="text-2xl">ACCOUNT</h1>

        <div className="mt-10 space-y-5 text-sm">
          <p>USERNAME: {session.user.name}</p>
          <p>EMAIL: {session.user.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-12 w-full rounded-md bg-rebecca-purple px-4 py-4 text-xs transition hover:brightness-125"
        >
          LOG OUT
        </button>
      </div>
    </main>
  );
}
