import React from 'react';

interface QoreBackgroundProps {
  showGridLines?: boolean;
  showFade?: boolean;
  showBlueAccent?: boolean;
  showVideo?: boolean;
  videoName?: 'galaxy' | 'glob' | 'hero-video' | 'blackhole';
  className?: string;
}

/**
 * Home-page backdrop adapted from MiladiCode/Animated-Portfolio:
 * one fixed galaxy video, a light-blended blackhole header accent, and no
 * dark content overlay. Foreground content is always placed above z-index 10.
 */
export default function QoreBackground({
  showVideo = true,
  videoName = 'galaxy',
  className = '',
}: QoreBackgroundProps) {
  const source = `/${videoName}.mp4`;

  return (
    <div aria-hidden="true" className={`portfolio-background ${className}`}>
      <div className="portfolio-background-base" />
      {showVideo && (
        <video
          className="portfolio-back-vid"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
        >
          <source src={source} type="video/mp4" />
        </video>
      )}
          <div className="portfolio-blackhole-box">
        <video autoPlay loop muted playsInline preload="metadata">
          <source src="/blackhole.mp4" type="video/mp4" />
        </video>
      </div></div>
  );
}