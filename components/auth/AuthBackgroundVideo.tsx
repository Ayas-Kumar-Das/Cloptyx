"use client";

import { useEffect, useRef, useState } from "react";

export function AuthBackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePlayback = () => {
      if (!videoRef.current) return;
      if (media.matches) {
        videoRef.current.pause();
      } else {
        void videoRef.current.play().catch(() => undefined);
      }
    };
    updatePlayback();
    media.addEventListener("change", updatePlayback);
    return () => media.removeEventListener("change", updatePlayback);
  }, []);

  return (
    <div className="auth-media" aria-hidden="true">
      {!failed && (
        <video
          ref={videoRef}
          className="auth-media-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          tabIndex={-1}
          onError={() => setFailed(true)}
        >
          <source src="/cloptyx-auth-background.mp4" type="video/mp4" />
        </video>
      )}
      <div className="auth-media-wash" />
    </div>
  );
}
