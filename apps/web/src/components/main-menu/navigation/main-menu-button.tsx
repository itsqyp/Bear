interface MainMenuButtonProps {
  label: string;
}

export default function MainMenuButton({ label }: MainMenuButtonProps) {
  return (
    <button className="main-menu-button" type="button">
      {label}
    </button>
  );
}
