import Image from "next/image";

export function Logo({ size = 44 }: { size?: number }) {
  return <div className="logo-frame" style={{ width: size, height: size }}>
    <Image src="/cloptyx-logo.png" alt="Cloptyx" width={size} height={size} className="h-full w-full object-contain" priority />
  </div>;
}
