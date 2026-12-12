import WallpaperBackground from "./wallpaper/wallpaper-background";

import MainMenuActions from "./navigation/main-menu-actions";
import AccountButton from "./navigation/account-button";
import HelpButton from "./navigation/help-button";

import "./main-menu.css";

export default function MainMenu() {
  return (
    <main className="main-menu">
      {/* Background */}
      <WallpaperBackground />

      {/* Account */}
      <div className="main-menu-account">
        <AccountButton />
      </div>

      {/* Main Actions */}
      <MainMenuActions />

      {/* Help */}
      <div className="main-menu-help">
        <HelpButton />
      </div>
    </main>
  );
}
