import Image from "next/image";

import accountLogo from "../../../../../../packages/shared/assets/mainmenu/accountlogo.png";

export default function AccountButton() {
  return (
    <button
      type="button"
      className="main-menu-icon-button"
      aria-label="Account"
    >
      <Image src={accountLogo} alt="Account" width={64} height={64} priority />
    </button>
  );
}
