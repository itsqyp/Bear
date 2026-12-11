"use client";

import type { AnimationEvent } from "react";

interface IntroCreditProps {
  onAnimationEnd: (event: AnimationEvent<HTMLParagraphElement>) => void;
}

export default function IntroCredit({ onAnimationEnd }: IntroCreditProps) {
  return (
    <p className="intro-credit" onAnimationEnd={onAnimationEnd}>
      Built By Abir Bro
    </p>
  );
}
