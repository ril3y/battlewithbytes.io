import { buttonClasses } from "@battlewithbytes/ui";
import { getBlogPostsByTag, getAllTags } from "@/lib/blog";
import Link from "next/link";
import Image from "next/image";
import { formatPostDate } from "@/lib/formatPostDate";
import { Metadata } from "next";

// Define the params type
type Params = {
  tag: string;
};

// Define the page props according to Next.js 15 requirements
interface PageProps {
  params: Promise<Params>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  // Await the params before using them
  const resolvedParams = await params;
  const { tag } = resolvedParams;

  return {
    title: `Posts Tagged with ${tag} | Battle With Bytes`,
    description: `Browse all blog posts tagged with ${tag} on Battle With Bytes.`,
  };
}

export function generateStaticParams() {
  const tags = getAllTags();
  return tags.map(({ tag }) => ({ tag: encodeURIComponent(tag) }));
}

export default async function TagPage({ params }: PageProps) {
  // Await the params before using them
  const resolvedParams = await params;
  const { tag } = resolvedParams;
  const decodedTag = decodeURIComponent(tag);
  const posts = getBlogPostsByTag(decodedTag);

  if (posts.length === 0) {
    return (
      <div className="min-h-screen py-16 px-4 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">No posts found</h1>
          <p className="mb-8">
            No posts were found with the tag &quot;{decodedTag}&quot;.
          </p>
          <Link
            href="/blog"
            data-ui="button"
            className={buttonClasses({ variant: "outline", size: "lg" })}
          >
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen py-16 px-4">
      <div className="max-w-7xl mx-auto">
        <header className="mb-12 text-center">
          <div className="inline-block bg-surface-3 text-accent px-4 py-2 rounded-full text-lg font-mono mb-4">
            #{decodedTag}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-mono mb-4">
            Posts Tagged with &quot;{decodedTag}&quot;
          </h1>
          <p className="text-xl text-ink-muted max-w-2xl mx-auto">
            {posts.length} {posts.length === 1 ? "post" : "posts"} found
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((post) => {
            const formattedDate = formatPostDate(post.date);

            return (
              <article
                key={post.slug}
                className="bg-black/50 border border-line rounded-lg overflow-hidden hover:border-accent/50 transition-all duration-300 transform hover:-translate-y-1"
              >
                {post.coverImage && (
                  <Link href={`/blog/${post.slug}`} className="block">
                    <div className="relative w-full h-56 md:h-64 overflow-hidden border-b border-line">
                      <Image
                        src={post.coverImage}
                        alt={post.title || "Blog post"}
                        fill
                        className="object-cover hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    </div>
                  </Link>
                )}

                <div className="p-6">
                  <div className="flex flex-wrap gap-2 mb-3">
                    {post.tags.map((t: string) => (
                      <Link
                        href={`/blog/tag/${t}`}
                        key={t}
                        className={`bg-surface-3 px-2 py-1 rounded-full text-xs font-mono ${
                          t.toLowerCase() === decodedTag.toLowerCase()
                            ? "text-ink border border-accent"
                            : "text-accent"
                        }`}
                      >
                        #{t}
                      </Link>
                    ))}
                  </div>

                  <h2 className="text-xl font-bold mb-3">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="hover:text-accent transition-colors"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  <p className="text-ink-muted mb-4 text-sm line-clamp-3">
                    {post.excerpt}
                  </p>

                  <div className="flex justify-between items-center text-sm text-ink-faint">
                    <span>{post.author}</span>
                    <time dateTime={post.date}>{formattedDate}</time>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/blog"
            data-ui="button"
            className={buttonClasses({ variant: "outline", size: "lg" })}
          >
            Back to All Posts
          </Link>
        </div>
      </div>
    </main>
  );
}
