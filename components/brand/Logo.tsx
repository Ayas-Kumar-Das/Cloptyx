import Image from "next/image";

export function Logo({ size = 44, prominent = false }: { size?: number; prominent?: boolean }) {
  return <div className="logo-frame" style={{ width: size, height: size }}>
    <Image src="/cloptyx-logo.png" alt="Cloptyx" width={size} height={size} className={`h-full w-full object-contain ${prominent ? "scale-[2.15]" : ""}`} priority />
  </div>;
}
