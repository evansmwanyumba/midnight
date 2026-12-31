import { useState } from 'react';

export function FireworksVideo({ enabled }: { enabled: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!enabled || failed) return <div className="fireworks-fallback" />;
  return (
    <>
      <video
        className="fireworks-video"
        autoPlay
        muted
        loop
        playsInline
        poster="/images/fireworks-fallback.jpg"
        onError={() => setFailed(true)}
      >
        <source src="/videos/fireworks-mobile.mp4" media="(max-width: 768px)" type="video/mp4" />
        <source src="/videos/fireworks.mp4" type="video/mp4" />
      </video>
      <div className="video-overlay" />
    </>
  );
}
