"use client";

import { createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "@battlewithbytes/ui";

const InsideLink = createContext(false);

/** Wraps the children of a link, so an image inside it stays a plain image. */
export function LinkScope({ children }: { children: React.ReactNode }) {
  return <InsideLink.Provider value={true}>{children}</InsideLink.Provider>;
}

/**
 * An image in a post or project page (plain markdown `![alt](src)`): click
 * it to see it full size. ImageWidget does the same for images placed by
 * hand with a caption and known dimensions.
 */
export default function ZoomableImage({ src, alt = "", className, ...rest }: React.ComponentProps<"img">) {
  const [open, setOpen] = useState(false);
  const insideLink = useContext(InsideLink);
  if (typeof src !== "string" || !src) return null;
  // A linked image follows its link: a button inside a link would do both.
  if (insideLink) {
    // eslint-disable-next-line @next/next/no-img-element -- markdown images have no known size for next/image
    return <img src={src} alt={alt} loading="lazy" className={`w-full rounded-lg ${className ?? ""}`} {...rest} />;
  }

  return (
    <>
      <button
        type="button"
        data-ui="button"
        onClick={() => setOpen(true)}
        aria-label={alt ? `View larger image: ${alt}` : "View larger image"}
        className="group relative block w-full cursor-zoom-in rounded-lg"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- markdown images have no known size for next/image */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={`w-full rounded-lg transition-opacity group-hover:opacity-90 ${className ?? ""}`}
          {...rest}
        />
      </button>
      {/* Outside the paragraph the image sits in: a dialog cannot be inside a <p>. */}
      {open &&
        createPortal(
          <Dialog open={open} onClose={() => setOpen(false)} size="full" flush title={alt || "Image"} bodyClassName="bg-ground">
            <button
              type="button"
              data-ui="button"
              onClick={() => setOpen(false)}
              aria-label="Close image"
              className="flex h-full w-full cursor-zoom-out items-center justify-center p-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- shown at its own size, fitted to the dialog */}
              <img src={src} alt={alt} className="max-h-full max-w-full rounded object-contain" />
            </button>
          </Dialog>,
          document.body,
        )}
    </>
  );
}
