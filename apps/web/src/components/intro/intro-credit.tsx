"use client";

interface IntroCreditProps {
  onAnimationEnd: () => void;
}

export default function IntroCredit({ onAnimationEnd }: IntroCreditProps) {
  return (
    <p className="intro-credit" onAnimationEnd={onAnimationEnd}>
      Built By Abir Bro
    </p>
  );
}
