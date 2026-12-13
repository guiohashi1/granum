import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { offlineSyncService } from '../services/granumService';
import type { PhotoAttachment } from '../types/granum';

interface PhotoPreviewProps {
  photo: PhotoAttachment;
  alt?: string;
  className?: string;
}

export const PhotoPreview: React.FC<PhotoPreviewProps> = ({
  photo,
  alt,
  className = 'w-full h-40 object-cover',
}) => {
  const [src, setSrc] = useState<string>(photo.previewUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let revokeUrl: string | null = null;
    let active = true;

    if (photo.previewUrl) {
      setSrc(photo.previewUrl);
      setFailed(false);
    } else if (photo.idbMediaId) {
      offlineSyncService.resolveMediaPreviewUrl(photo.idbMediaId).then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        if (url) {
          revokeUrl = url;
          setSrc(url);
          setFailed(false);
        } else {
          setFailed(true);
        }
      });
    } else {
      setFailed(true);
    }

    return () => {
      active = false;
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
    };
  }, [photo.previewUrl, photo.idbMediaId]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-[#E7F3EE]/60 text-[#5C6B66] ${className}`}
      >
        <ImageOff className="w-5 h-5" />
        <span className="text-xs truncate max-w-[90%] px-2">{photo.fileName}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || photo.caption || photo.fileName}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
