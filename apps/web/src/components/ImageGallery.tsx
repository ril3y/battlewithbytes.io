"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, IconButton } from "@battlewithbytes/ui";

export interface GalleryImage {
  src: string;
  alt: string;
  /** Shown under the thumbnail and in the viewer. Falls back to alt. */
  caption?: string;
}

interface ImageGalleryProps {
  images: GalleryImage[];
  /** Thumbnails per row on a wide screen. */
  columns?: 2 | 3 | 4;
}

const COLUMNS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

/**
 * A grid of thumbnails for a post. Click one to open it full size; the
 * arrows, or the left and right keys, step through the rest.
 *
 * In MDX: <ImageGallery images={[{ src: "/images/...", alt: "...", caption: "..." }]} />
 */
export default function ImageGallery({
  images,
  columns = 3,
}: ImageGalleryProps) {
  const [index, setIndex] = useState<number | null>(null);
  if (!images?.length) return null;

  const current = index === null ? null : images[index];
  const step = (by: number) =>
    setIndex((i) =>
      i === null ? i : (i + by + images.length) % images.length,
    );

  return (
    <>
      <ul
        className={`not-prose my-6 grid list-none grid-cols-1 gap-3 p-0 ${COLUMNS[columns]}`}
      >
        {images.map((image, i) => (
          <li key={image.src} className="m-0">
            <button
              type="button"
              data-ui="button"
              onClick={() => setIndex(i)}
              className="group block w-full cursor-zoom-in overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-line-strong"
            >
              <span className="sr-only">View larger image: </span>
              {/* eslint-disable-next-line @next/next/no-img-element -- static export, sizes not known to next/image */}
              <img
                src={image.src}
                alt={image.alt}
                loading="lazy"
                className="aspect-video w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span className="block truncate px-3 py-2 font-mono text-xs text-ink-muted">
                {image.caption ?? image.alt}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {current &&
        index !== null &&
        createPortal(
          // Keys are handled here, around the dialog and not on the window, so
          // the arrows also work while focus is on the dialog's Close button.
          <div
            className="contents"
            onKeyDown={(e) => {
              if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              step(e.key === "ArrowLeft" ? -1 : 1);
            }}
          >
            <Dialog
              open
              onClose={() => setIndex(null)}
              size="full"
              flush
              title={current.caption ?? current.alt}
              description={`${index + 1} of ${images.length}`}
              bodyClassName="bg-ground"
            >
              <div
                className="relative flex h-full w-full items-center justify-center p-2 outline-none"
                tabIndex={-1}
                data-autofocus
              >
                <span className="sr-only" aria-live="polite">
                  Image {index + 1} of {images.length}:{" "}
                  {current.caption ?? current.alt}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- shown at its own size, fitted to the dialog */}
                <img
                  src={current.src}
                  alt={current.alt}
                  className="max-h-full max-w-full rounded object-contain"
                />
                {images.length > 1 && (
                  <>
                    <IconButton
                      label="Previous image"
                      onClick={() => step(-1)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 bg-surface/80"
                    >
                      <ChevronLeft aria-hidden />
                    </IconButton>
                    <IconButton
                      label="Next image"
                      onClick={() => step(1)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-surface/80"
                    >
                      <ChevronRight aria-hidden />
                    </IconButton>
                  </>
                )}
              </div>
            </Dialog>
          </div>,
          document.body,
        )}
    </>
  );
}
