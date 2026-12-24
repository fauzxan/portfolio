import type { ReactNode } from "react";
import { SoundProvider } from "../components/SoundToggle";

// One player for every pursuits page, so the music carries on through the click-throughs.
export default function PursuitsLayout({ children }: { children: ReactNode }) {
  return <SoundProvider src="/audio/mos-questions.mp3">{children}</SoundProvider>;
}
