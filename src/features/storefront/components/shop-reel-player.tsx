"use client";

import { useState } from "react";
import type { StoreLocale } from "../types";
import { shopCopy } from "../shop-copy";

export interface ProductReel {
  id: string;
  title: string;
  videoSrc: string;
  poster?: string;
}

function ReelVideo({
  reel,
  language,
}: {
  reel: ProductReel;
  language: StoreLocale;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="ix-reel-stage">
      <video
        src={reel.videoSrc}
        poster={reel.poster}
        controls
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={reel.title}
        onError={() => setFailed(true)}
      />
      {failed && (
        <p className="ix-reel-error" role="alert">
          {shopCopy[language].videoUnavailable}
        </p>
      )}
    </div>
  );
}

export function ShopReelPlayer({
  reels,
  initialId,
  language,
}: {
  reels: ProductReel[];
  initialId?: string;
  language: StoreLocale;
}) {
  const [selectedId, setSelectedId] = useState(initialId);
  const active = reels.find((reel) => reel.id === selectedId) ?? reels[0];
  if (!active)
    return <p className="ix-empty-note">{shopCopy[language].noPreviews}</p>;
  return (
    <div className="ix-reel-player">
      <ReelVideo
        key={`${active.id}-${active.videoSrc}`}
        reel={active}
        language={language}
      />
      <p className="ix-reel-title">{active.title}</p>
      {reels.length > 1 && (
        <div
          className="ix-reel-selector"
          role="group"
          aria-label={shopCopy[language].showcase}
        >
          {reels.map((reel) => (
            <button
              type="button"
              key={reel.id}
              aria-pressed={active.id === reel.id}
              onClick={() => setSelectedId(reel.id)}
            >
              {reel.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
