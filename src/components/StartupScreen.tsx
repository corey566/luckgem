import { useEffect, useRef, useState } from 'react';

type StartupScreenProps = {
  visible: boolean;
  onComplete?: () => void;
};

const HLS_URL = '/assets/loader/hls/master.m3u8';
const FALLBACK_URL = '/assets/loader/loader-bootstrap.mp4';
const POSTER_URL = '/assets/loader/loader-poster.jpg';

export default function StartupScreen({ visible, onComplete }: StartupScreenProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const startedAtRef = useRef(performance.now());
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const video = videoRef.current;
    if (!video) return;

    let destroyed = false;
    let hls: { destroy: () => void } | null = null;
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const markReady = () => setVideoReady(true);
    video.addEventListener('playing', markReady, { once: true });
    video.addEventListener('canplay', markReady, { once: true });

    if (reduceMotion) {
      setVideoReady(true);
    } else if (saveData) {
      video.src = FALLBACK_URL;
      video.play().catch(() => setVideoReady(true));
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = HLS_URL;
      video.play().catch(() => {
        video.src = FALLBACK_URL;
        video.play().catch(() => setVideoReady(true));
      });
    } else {
      import('hls.js')
        .then(({ default: Hls }) => {
          if (destroyed || !Hls.isSupported()) {
            video.src = FALLBACK_URL;
            video.play().catch(() => setVideoReady(true));
            return;
          }
          const instance = new Hls({
            startLevel: 0,
            capLevelToPlayerSize: true,
            maxBufferLength: 8,
            maxMaxBufferLength: 16,
            backBufferLength: 0,
            enableWorker: true,
          });
          hls = instance;
          instance.loadSource(HLS_URL);
          instance.attachMedia(video);
          instance.on(Hls.Events.MANIFEST_PARSED, () => {
            video.play().catch(() => {
              video.src = FALLBACK_URL;
              video.play().catch(() => setVideoReady(true));
            });
          });
          instance.on(Hls.Events.ERROR, (_event, data) => {
            if (!data.fatal) return;
            instance.destroy();
            hls = null;
            video.src = FALLBACK_URL;
            video.play().catch(() => setVideoReady(true));
          });
        })
        .catch(() => {
          video.src = FALLBACK_URL;
          video.play().catch(() => setVideoReady(true));
        });
    }

    return () => {
      destroyed = true;
      hls?.destroy();
      video.removeEventListener('playing', markReady);
      video.removeEventListener('canplay', markReady);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const minVisible = 2200;
    const maxVisible = 4800;
    const elapsed = performance.now() - startedAtRef.current;
    const wait = videoReady
      ? Math.max(0, minVisible - elapsed)
      : Math.max(0, maxVisible - elapsed);
    const timer = window.setTimeout(() => onComplete?.(), wait);
    return () => window.clearTimeout(timer);
  }, [visible, videoReady, onComplete]);

  return (
    <div className={`startup-screen ${visible ? 'is-visible' : ''}`} aria-hidden={!visible}>
      <video
        ref={videoRef}
        className="startup-video"
        poster={POSTER_URL}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      />
      <div className="startup-veil" aria-hidden="true" />
      <div className="startup-mark" aria-label="LuckGem is opening">
        <img className="startup-logo" src="/assets/brand/luckgem-wordmark.webp" alt="LuckGem" />
        <span className="startup-kicker">SRI LANKA · PRIVATE JEWELLERY STUDIO</span>
        <h1>Natural stones. Made personal.</h1>
        <p>Opening the LuckGem collection</p>
        <div className="startup-rule"><span /></div>
      </div>
    </div>
  );
}
