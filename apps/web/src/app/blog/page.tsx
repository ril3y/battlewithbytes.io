import { getBlogPostsMetadata } from "@/lib/blog";
import { formatPostDate } from "@/lib/formatPostDate";
import BlogCard from "@/components/BlogCard";

export const metadata = {
  title: "Blog | Battle With Bytes",
  description:
    "Technical articles on cybersecurity, embedded hardware, and software engineering",
};

export default function BlogPage() {
  const posts = getBlogPostsMetadata();

  return (
    <main className="min-h-screen py-16 px-4">
      <div className="max-w-7xl mx-auto">
        <header className="mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-bold font-mono mb-4 glow-text">
            <span className="text-accent">&lt;</span> Blog{" "}
            <span className="text-accent">/&gt;</span>
          </h1>
          <p className="text-xl text-ink-muted max-w-2xl mx-auto">
            Insights on cybersecurity, embedded hardware, and software
            engineering.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts && posts.length > 0 ? (
            posts.map((post) => {
              const formattedDate = formatPostDate(post.date);
              return (
                <BlogCard
                  key={post.slug}
                  post={post}
                  formattedDate={formattedDate}
                />
              );
            })
          ) : (
            <div className="col-span-3 text-center py-12">
              <p className="text-ink-muted text-lg">No blog posts found.</p>
              <p className="text-ink-faint mt-2">
                Check back soon for new content!
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
