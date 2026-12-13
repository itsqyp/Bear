"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";

import accountLogo from "../../../../../../packages/shared/assets/mainmenu/accountlogo.png";

import { useSession } from "@/lib/auth-client";

export default function AccountButton() {
  const router = useRouter();

  const { data: session, isPending } = useSession();

  function handleAccountClick() {
    if (isPending) {
      return;
    }

    if (session?.user) {
      router.push("/account");
      return;
    }

    router.push("/signup");
  }

  return (
    <button
      type="button"
      className="main-menu-icon-button"
      aria-label="Account"
      onClick={handleAccountClick}
      disabled={isPending}
    >
      <Image src={accountLogo} alt="Account" width={64} height={64} priority />
    </button>
  );
}
