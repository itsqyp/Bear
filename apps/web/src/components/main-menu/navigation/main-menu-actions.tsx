import MainMenuButton from "./main-menu-button";

export default function MainMenuActions() {
  return (
    <nav className="main-menu-actions">
      <MainMenuButton label="FIND GAME" />

      <MainMenuButton label="CREATE GAME" />

      <MainMenuButton label="CREATE CUSTOM SERVER" />
    </nav>
  );
}
