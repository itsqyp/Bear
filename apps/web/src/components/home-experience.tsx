"use client";

import { useState } from "react";

import IntroScreen from "./intro/intro-screen";
import GameLobby from "./game-lobby";

export default function HomeExperience() {
  const [introFinished, setIntroFinished] = useState(false);

  return (
    <>
      <GameLobby />

      {!introFinished && (
        <IntroScreen onComplete={() => setIntroFinished(true)} />
      )}
    </>
  );
}
