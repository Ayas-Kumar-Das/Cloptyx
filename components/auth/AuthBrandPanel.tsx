import Image from "next/image";
import TypewriterTitle from "@/components/kokonutui/type-writer";
import { KineticText } from "@/components/ui/kinetic-text";

const taglines = [
  { text: "Manage Smarter.", deleteAfter: true, pauseAfter: 1200 },
  { text: "Secure Better.", deleteAfter: true, pauseAfter: 1200 },
  { text: "Grow Faster.", deleteAfter: true, pauseAfter: 1200 },
];

export function AuthBrandPanel() {
  return (
    <section className="auth-brand-panel" aria-label="Cloptyx">
      <div className="auth-brand-lockup">
        <Image
          src="/cloptyx-logo.svg"
          alt="Cloptyx"
          width={1056}
          height={576}
          className="auth-brand-logo"
          priority
          unoptimized
        />
        <KineticText text="Cloptyx" as="h1" className="auth-brand-name" />
        <div className="auth-tagline" aria-label="Manage Smarter. Secure Better. Grow Faster.">
          <TypewriterTitle
            sequences={taglines}
            typingSpeed={72}
            deleteSpeed={38}
            startDelay={350}
            loopDelay={500}
            pauseBeforeDelete={1200}
            naturalVariance
            autoLoop
          />
        </div>
      </div>
    </section>
  );
}
