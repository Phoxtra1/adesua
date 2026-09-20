import { useState } from "react";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface InstitutionImageProps {
  src?: string;
  alt: string;
  className?: string;
  imageClassName?: string;
}

export function InstitutionImage({ src, alt, className, imageClassName }: InstitutionImageProps) {
  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(src?.trim()) && !failed;

  return (
    <div className={cn("overflow-hidden bg-muted", className)}>
      {hasImage ? (
        <img
          src={src}
          alt={alt}
          className={cn("h-full w-full object-cover", imageClassName)}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-secondary text-muted-foreground" role="img" aria-label={`${alt} image unavailable`}>
          <Building2 className="h-1/3 w-1/3 max-h-12 max-w-12" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}