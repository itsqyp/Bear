import Image from "next/image";

import wallpaper from "../../../../../packages/shared/assets/mainmenu/mainmenu-1.png";

import MainMenuActions from "./navigation/main-menu-actions";
import AccountButton from "./navigation/account-button";
import HelpButton from "./navigation/help-button";

import "./main-menu.css";

export default function MainMenu() {
  return (
    <main className="main-menu">
      {/* Background */}
      <Image
        src={wallpaper}
        alt="Main menu background"
        fill
        priority
        sizes="100vw"
        className="main-menu-wallpaper"
      />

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
