"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const GITHUB_DOCS_BASE = "https://github.com/mdostal/allergy-locator/blob/main";

function resolveDocHref(href: string | undefined): { url: string; external: boolean } | null {
  if (!href) return null;
  if (/^https?:\/\//i.test(href)) {
    return { url: href, external: true };
  }
  if (/\.md(#.*)?$/i.test(href)) {
    const cleaned = href.replace(/^\.\.\//, "docs/").replace(/^\.\//, "docs/story/");
    const normalized = cleaned.startsWith("docs/") ? cleaned : `docs/story/${cleaned}`;
    return { url: `${GITHUB_DOCS_BASE}/${normalized}`, external: true };
  }
  return { url: href, external: false };
}

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="prose prose-zinc max-w-none dark:prose-invert prose-headings:text-text-primary prose-p:text-text-secondary prose-li:text-text-secondary prose-strong:text-text-primary prose-a:text-text-link">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children, ...props }) {
            const resolved = resolveDocHref(href);
            if (!resolved) return <span>{children}</span>;
            if (resolved.external) {
              return (
                <a
                  href={resolved.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-text-link underline decoration-border-strong underline-offset-2 hover:decoration-current"
                  {...props}
                >
                  {children}
                </a>
              );
            }
            return (
              <a href={resolved.url} {...props}>
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
