"use client";

import { useEffect, useSyncExternalStore, useState } from "react";
import Image from "next/image";

import wallpaper from "../../../../../packages/shared/assets/wallpaper1.png";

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

  const documentLoaded = useSyncExternalStore(
    subscribeToPageLoad,
    getPageLoadSnapshot,
    getServerPageLoadSnapshot,
  );

  const isExiting = imageLoaded && documentLoaded && animationFinished;

  useEffect(() => {
    if (!isExiting) {
      return;
    }

    const timeout = window.setTimeout(() => {
      onComplete();
    }, 800);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [isExiting, onComplete]);

  return (
    <div className={`intro-screen ${isExiting ? "intro-screen--exiting" : ""}`}>
      <Image
        src={wallpaper}
        alt="Bear game wallpaper"
        fill
        priority
        sizes="100vw"
        className="intro-wallpaper"
        onLoad={() => setImageLoaded(true)}
      />

      <div
        className={`intro-content ${
          imageLoaded ? "intro-content--visible" : ""
        }`}
      >
        <IntroTitle />

        <IntroSubtitle />

        <IntroCredit onAnimationEnd={() => setAnimationFinished(true)} />
      </div>
    </div>
  );
}
