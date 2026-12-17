"use client";

import React, { useState } from "react";
import { Dialog } from "@battlewithbytes/ui";
import Image, { ImageProps } from "next/image";

interface ImageWidgetProps extends Omit<ImageProps, "alt"> {
  alt: string; // Make alt explicitly required
  caption?: string;
  containerClassName?: string; // Optional class for the main wrapper
  imageClassName?: string; // Optional class for the Next Image component itself
  // Allow any other Next.js ImageProps like priority, quality, fill, sizes, etc.
}

const ImageWidget: React.FC<ImageWidgetProps> = ({
  src,
  alt,
  width,
  height,
  caption,
  containerClassName = "",
  imageClassName = "",
  priority,
  quality,
  fill,
  sizes,
  ...rest
}) => {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const openLightbox = () => setIsLightboxOpen(true);
  const closeLightbox = () => setIsLightboxOpen(false);

  // Determine props for Next Image based on whether `fill` is used
  const imageProps: ImageProps = fill
    ? {
        src,
        alt,
        fill: true,
        sizes,
        priority,
        quality,
        className: `rounded-lg ${imageClassName}`,
        ...rest,
      }
    : {
        src,
        alt,
        width,
        height,
        priority,
        quality,
        className: `rounded-lg ${imageClassName}`,
        ...rest,
      };

  return (
    <div className={`my-6 ${containerClassName}`}>
      <figure className="relative">
        <button
          type="button"
          data-ui="button"
          className="block w-full cursor-zoom-in rounded-lg"
          onClick={openLightbox}
          aria-label={`View larger image: ${alt}`}
        >
          <Image {...imageProps} alt={alt} />
        </button>
        {caption && (
          <figcaption className="mt-2 text-center text-sm italic text-ink-muted">
            {caption}
          </figcaption>
        )}
      </figure>

      <Dialog
        open={isLightboxOpen}
        onClose={closeLightbox}
        size="full"
        flush
        title={caption || alt}
        bodyClassName="relative bg-ground"
      >
        <Image
          src={src}
          alt={alt}
          className="object-contain"
          fill
          sizes="100vw"
          quality={quality}
          priority
        />
      </Dialog>
    </div>
  );
};

export default ImageWidget;
