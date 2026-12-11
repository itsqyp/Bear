"use client";

import { useEffect, useSyncExternalStore, useState } from "react";
import Image from "next/image";

import wallpaper from "../../../../../packages/shared/assets/wallpaper1.png";
import mobileWallpaper from "../../../../../packages/shared/assets/mobilewallpaper1.png";
import IntroTitle from "./intro-title";
import IntroSubtitle from "./intro-subtitle";
import IntroCredit from "./intro-credit";

import "./intro-screen.css";

interface IntroScreenProps {
  onComplete: () => void;
}

function subscribeToPageLoad(callback: () => void) {
  window.addEventListener("load", callback);

  return () => {
    window.removeEventListener("load", callback);
  };
}

function getPageLoadSnapshot() {
  return document.readyState === "complete";
}

function getServerPageLoadSnapshot() {
  return false;
}

export default function IntroScreen({ onComplete }: IntroScreenProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [animationFinished, setAnimationFinished] = useState(false);
  const [shouldFadeOut, setShouldFadeOut] = useState(false);

  const documentLoaded = useSyncExternalStore(
    subscribeToPageLoad,
    getPageLoadSnapshot,
    getServerPageLoadSnapshot,
  );

  const introReady = imageLoaded && documentLoaded && animationFinished;

  // Prevent background scrolling while the intro is displayed.
  useEffect(() => {
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  // Wait 5 seconds after the final text animation finishes.
  useEffect(() => {
    if (!introReady) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setShouldFadeOut(true);
    }, 5000);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [introReady]);

  // Complete the transition after the 800ms fade-out.
  useEffect(() => {
    if (!shouldFadeOut) {
      return;
    }

    const timeout = window.setTimeout(() => {
      onComplete();
    }, 800);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [shouldFadeOut, onComplete]);

  return (
    <div
      className={`intro-screen ${shouldFadeOut ? "intro-screen--exiting" : ""}`}
    >
      <picture className="intro-wallpaper-container">
        <source media="(max-width: 767px)" srcSet={mobileWallpaper.src} />

        <Image
          src={wallpaper}
          alt="Bear game wallpaper"
          fill
          priority
          sizes="100vw"
          className="intro-wallpaper"
          onLoad={() => setImageLoaded(true)}
        />
      </picture>

      <div
        className={`intro-content ${
          imageLoaded ? "intro-content--visible" : ""
        }`}
      >
        <IntroTitle />

        <IntroSubtitle />

        <IntroCredit
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) {
              setAnimationFinished(true);
            }
          }}
        />
      </div>
    </div>
  );
}
