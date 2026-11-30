"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Utensils } from "lucide-react";

export function MenuImage({ src, alt, sizes, className = "object-cover" }: { src: string; alt: string; sizes: string; className?: string }) {
  const [failedSource, setFailedSource] = useState("");
  useEffect(() => {
    const retryFailedImage = () => {
      if (document.visibilityState === "visible") setFailedSource("");
    };
    window.addEventListener("focus", retryFailedImage);
    document.addEventListener("visibilitychange", retryFailedImage);
    return () => {
      window.removeEventListener("focus", retryFailedImage);
      document.removeEventListener("visibilitychange", retryFailedImage);
    };
  }, []);

  if (!src || failedSource === src) {
    return <div role="img" aria-label={alt} className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground"><Utensils className="size-7" /></div>;
  }
  return <Image src={src} alt={alt} fill sizes={sizes} className={className} onError={() => setFailedSource(src)} />;
}
