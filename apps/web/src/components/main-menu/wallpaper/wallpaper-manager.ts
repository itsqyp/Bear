export type WallpaperDirection =
  "top-to-bottom" | "bottom-to-top" | "left-to-right" | "right-to-left";

export interface Wallpaper {
  id: string;
  src: string;
}

export function getNextWallpaper(
  wallpapers: Wallpaper[],
  currentWallpaperId: string,
): Wallpaper | null {
  const availableWallpapers = wallpapers.filter(
    (wallpaper) => wallpaper.id !== currentWallpaperId,
  );

  if (availableWallpapers.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * availableWallpapers.length);

  return availableWallpapers[randomIndex];
}

export function getRandomDirection(): WallpaperDirection {
  const directions: WallpaperDirection[] = [
    "top-to-bottom",
    "bottom-to-top",
    "left-to-right",
    "right-to-left",
  ];

  const randomIndex = Math.floor(Math.random() * directions.length);

  return directions[randomIndex];
}
