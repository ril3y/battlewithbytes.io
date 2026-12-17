"use client";

import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import GiscusComments from "./GiscusComments";
import TableOfContents from "./TableOfContents";

// Prism theme for the build-time-highlighted markup emitted by
// rehype-prism-plus (see MdxContent)
import "prismjs/themes/prism-tomorrow.css";

interface BlogPostProps {
  /** Server-rendered MDX content (see MdxContent). */
  children: React.ReactNode;
  metadata: {
    title: string;
    date: string;
    excerpt: string;
    tags: string[];
    author: string;
    coverImage?: string;
  };
}

export default function BlogPost({ children, metadata }: BlogPostProps) {
  const formattedDate = format(new Date(metadata.date), "MMMM d, yyyy");

  return (
    <article className="relative max-w-4xl mx-auto px-4 py-8">
      <TableOfContents key={metadata.title} contentId="post-content" />
      {/* Header section outside of MDX content */}
      <div className="mb-6">
        {/* Cover image */}
        {metadata.coverImage && (
          <div className="relative w-full h-64 md:h-96 mb-8 rounded-lg overflow-hidden">
            <Image
              src={metadata.coverImage}
              alt={metadata.title}
              fill
              className="object-cover"
              priority
            />
          </div>
        )}

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-4">
          {metadata.tags.map((tag: string) => (
            <Link
              href={`/blog/tag/${tag}`}
              key={tag}
              className="bg-surface-3 text-accent px-3 py-1 rounded-full text-xs font-mono hover:bg-surface-3 transition-colors"
            >
              #{tag}
            </Link>
          ))}
        </div>

        {/* Title and metadata */}
        <header className="mb-4">
          <h1 className="text-3xl md:text-5xl font-bold font-mono mb-4 text-ink glow-text">
            {metadata.title}
          </h1>
          {metadata.excerpt && (
            <p className="text-ink-muted text-xl font-mono mb-4">
              {metadata.excerpt}
            </p>
          )}
        </header>
      </div>

      {/* MDX content, rendered on the server and passed in as children */}
      <div
        id="post-content"
        className="prose prose-invert prose-green max-w-none bg-black/20 p-6 md:p-8 rounded-lg border border-line shadow-lg"
      >
        {children}
      </div>
      {/* Byline below content */}
      <div className="flex items-center justify-end text-ink-faint text-xs mt-4 font-mono">
        <span>{metadata.author}</span>
        <span className="mx-2">•</span>
        <time dateTime={metadata.date}>{formattedDate}</time>
      </div>

      {/* Comments */}
      <GiscusComments />
    </article>
  );
}
