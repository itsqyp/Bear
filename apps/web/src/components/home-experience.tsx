"use client";

import { useRouter } from "next/navigation";

import IntroScreen from "./intro/intro-screen";

export default function HomeExperience() {
  const router = useRouter();

  function handleIntroComplete() {
    router.replace("/mainmenu");
  }

  return <IntroScreen onComplete={handleIntroComplete} />;
}
