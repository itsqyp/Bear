"use client";

import { useEffect, useState } from "react";

import wallpaperData from "@bear/data/mainmenuwallpaper.json";

import {
  getNextWallpaper,
  getRandomDirection,
  type Wallpaper,
  type WallpaperDirection,
} from "./wallpaper-manager";

import "./wallpaper-background.css";

const wallpapers: Wallpaper[] = wallpaperData.wallpapers;

const WALLPAPER_DISPLAY_DURATION = 8000;
const TRANSITION_DURATION = 1200;

interface IncomingWallpaper {
  wallpaper: Wallpaper;
  direction: WallpaperDirection;
}

export default function WallpaperBackground() {
  const [currentWallpaper, setCurrentWallpaper] = useState<Wallpaper>(
    wallpapers[0],
  );

  const [incomingWallpaper, setIncomingWallpaper] =
    useState<IncomingWallpaper | null>(null);

  // Automatically prepare the next wallpaper.
  useEffect(() => {
    if (incomingWallpaper || wallpapers.length < 2) {
      return;
    }

    let cancelled = false;

    const timeout = window.setTimeout(async () => {
      const nextWallpaper = getNextWallpaper(wallpapers, currentWallpaper.id);

      if (!nextWallpaper) {
        return;
      }

      // Preload the next wallpaper before starting the transition.
      const image = new window.Image();

      image.src = nextWallpaper.src;

      try {
        await image.decode();
      } catch {
        // Skip this transition if the image cannot be loaded.
        return;
      }

      if (cancelled) {
        return;
      }

      setIncomingWallpaper({
        wallpaper: nextWallpaper,
        direction: getRandomDirection(),
      });
    }, WALLPAPER_DISPLAY_DURATION);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [currentWallpaper, incomingWallpaper]);

  // Complete the transition when the incoming wallpaper finishes animating.
  function handleTransitionEnd() {
    if (!incomingWallpaper) {
      return;
    }

    setCurrentWallpaper(incomingWallpaper.wallpaper);
    setIncomingWallpaper(null);
  }

  return (
    <div className="wallpaper-background">
      {/* Current wallpaper */}
      <div
        className="wallpaper-layer wallpaper-layer--current"
        style={{
          backgroundImage: `url("${currentWallpaper.src}")`,
        }}
      />

      {/* Incoming wallpaper */}
      {incomingWallpaper && (
        <div
          className={`wallpaper-layer wallpaper-transition--${incomingWallpaper.direction}`}
          style={{
            backgroundImage: `url("${incomingWallpaper.wallpaper.src}")`,
            animationDuration: `${TRANSITION_DURATION}ms`,
          }}
          onAnimationEnd={handleTransitionEnd}
        />
      )}
    </div>
  );
}
