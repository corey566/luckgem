import { useEffect, useState, type ImgHTMLAttributes, type SyntheticEvent } from 'react';
import { Gem } from 'lucide-react';

type SmartImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src?: string | null;
  fit?: 'cover' | 'contain';
  fallbackLabel?: string;
  wrapperClassName?: string;
};

export default function SmartImage({
  src,
  alt = '',
  fit = 'cover',
  fallbackLabel = 'Image unavailable',
  wrapperClassName = '',
  onError,
  ...imgProps
}: SmartImageProps) {
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setFailed(!src);
  }, [src]);

  const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
    setFailed(true);
    onError?.(event);
  };

  return (
    <span className={`ref-smart-image${failed ? ' is-fallback' : ''}${wrapperClassName ? ` ${wrapperClassName}` : ''}`} data-fit={fit}>
      {!failed && src ? (
        <img {...imgProps} src={src} alt={alt} onError={handleError} />
      ) : (
        <span className="ref-smart-image-fallback" role="img" aria-label={alt || fallbackLabel}>
          <span className="ref-smart-gem"><Gem strokeWidth={1.25} /></span>
          <strong>{fallbackLabel}</strong>
          <small>The piece details remain available.</small>
        </span>
      )}
    </span>
  );
}
