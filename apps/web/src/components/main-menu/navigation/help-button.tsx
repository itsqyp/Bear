import Image from "next/image";

import questionLogo from "../../../../../../packages/shared/assets/mainmenu/questionLogo.png";

export default function HelpButton() {
  return (
    <button
      type="button"
      className="main-menu-icon-button"
      aria-label="Help and settings"
    >
      <Image
        src={questionLogo}
        alt="Help and settings"
        width={64}
        height={64}
        priority
      />
    </button>
  );
}
