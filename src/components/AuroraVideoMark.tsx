import { useEffect, useState } from 'react';

type Props = {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
};

type NavigatorWithConnection = Navigator & {
  connection?: { saveData?: boolean };
};

export default function AuroraVideoMark({ className = '', size = 'sm', label = 'Aurora' }: Props) {
  const [still, setStill] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const connection = (navigator as NavigatorWithConnection).connection;
    const update = () => setStill(Boolean(media?.matches || connection?.saveData));
    update();
    media?.addEventListener?.('change', update);
    return () => media?.removeEventListener?.('change', update);
  }, []);

  return (
    <span className={`ref-aurora-video-mark ${size} ${className}`.trim()} aria-label={label} role="img">
      {still ? (
        <img src="/assets/loader/loader-poster.jpg" alt="" aria-hidden="true" />
      ) : (
        <video
          src="/assets/loader/loader-bootstrap.mp4"
          poster="/assets/loader/loader-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
      )}
      <span className="ref-aurora-video-mark-glow" aria-hidden="true" />
    </span>
  );
}
