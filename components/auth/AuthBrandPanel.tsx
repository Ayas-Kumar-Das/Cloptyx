import Image from "next/image";
import { KineticText } from "@/components/ui/kinetic-text";
import { WordRotate } from "@/components/ui/word-rotate";

const taglines = [
  "M a n a g e   S m a r t e r .",
  "S e c u r e   B e t t e r .",
  "G r o w   F a s t e r .",
];

export function AuthBrandPanel() {
  return (
    <section className="auth-brand-panel" aria-label="Cloptyx">
      <div className="auth-brand-lockup">
        <div className="auth-brand-mark">
          <Image
            src="/cloptyx-logo.svg"
            alt=""
            width={1056}
            height={576}
            className="auth-brand-logo"
            priority
            unoptimized
          />
        </div>
        <div className="auth-brand-copy">
          <KineticText text="Cloptyx" as="h1" className="auth-brand-name" />
          <div className="auth-tagline" aria-label="Manage Smarter. Secure Better. Grow Faster.">
            <WordRotate
              words={taglines}
              duration={2400}
              className="auth-tagline-word"
              motionProps={{
                initial: { opacity: 0, scale: 0.985, filter: "blur(4px)" },
                animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
                exit: { opacity: 0, scale: 0.985, filter: "blur(4px)" },
                transition: { duration: 0.32, ease: "easeOut" },
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
