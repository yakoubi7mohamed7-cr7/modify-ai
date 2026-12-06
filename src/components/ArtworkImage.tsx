import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';
import { getMoodFallbackArtwork } from '../utils/moodTheme';

interface ArtworkImageProps {
  src?: string | null;
  alt: string;
  mood?: string | null;
  className?: string;
}
export const ArtworkImage: React.FC<ArtworkImageProps> = ({
  src,
  alt,
  mood,
  className = '',
}) => {
  const [errored, setErrored] = useState(false);
  const resolvedSrc = !errored && src ? src : getMoodFallbackArtwork(mood);

  if (errored && !resolvedSrc) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-violet-950 via-slate-900 to-indigo-950 text-violet-300 ${className}`}
      >
        <Disc3 className="w-8 h-8 opacity-75" />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!errored) setErrored(true);
      }}
      className={`object-cover ${className}`}
    />
  );
};
