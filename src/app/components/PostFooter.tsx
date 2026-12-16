import React from "react";
import Link from "next/link";
import { PostMetadata } from "@/types/blog";
import { SITE_URL } from "@/lib/site";
import { SignOff } from "./SignOff";
import { ArrowIcon, NameMark, OutArrowIcon, Rule, Underline, WaveIcon } from "./ink";

interface PostFooterProps {
  prevPost?: PostMetadata | null;
  nextPost?: PostMetadata | null;
}

export const PostFooter = ({ prevPost, nextPost }: PostFooterProps) => {
  return (
    <footer className="ar-footer">
      <SignOff />

      <aside className="ar-author" aria-label="About the author">
        <Rule className="ar-rule ar-rule-top" />

        <div className="ar-author-placard">
          <a href={SITE_URL} className="ar-author-mark-link" aria-label="Toluwalope Adegoke — home">
            <NameMark className="ar-author-mark" />
          </a>
          <p className="ar-author-meta">
            <span>Software developer</span>
            <span>Lagos, Nigeria</span>
          </p>
        </div>

        <div className="ar-author-body">
          <p className="ar-author-bio">
            I build web apps and small tools that solve real problems. Right now I&apos;m learning AI engineering.
          </p>

          <nav className="ar-author-links" aria-label="Author links">
            <a href={`${SITE_URL}/#contact`} className="ar-author-hi">
              <WaveIcon className="ar-author-wave" />
              <span className="ar-author-hi-text">
                Say hi
                <Underline className="ar-author-hi-underline" />
              </span>
            </a>

            <a href="https://x.com/Tolu_dev" target="_blank" rel="noopener noreferrer" className="ar-author-link">
              X<OutArrowIcon className="ar-author-icon" />
            </a>
            <a href="https://github.com/ulot2" target="_blank" rel="noopener noreferrer" className="ar-author-link">
              GitHub
              <OutArrowIcon className="ar-author-icon" />
            </a>
            <a href={SITE_URL} className="ar-author-link">
              Portfolio
              <ArrowIcon className="ar-author-icon ar-author-onward" />
            </a>
          </nav>
        </div>
      </aside>

      {(prevPost || nextPost) && (
        <nav className="ar-more" aria-label="More writing">
          <Rule className="ar-rule ar-rule-top" />
          {prevPost ? (
            <Link href={`/${prevPost.slug}`} className="ar-more-link ar-more-prev">
              <span className="ar-more-label">
                <ArrowIcon className="ar-more-icon" />
                Earlier
              </span>
              <span className="ar-more-title">
                {prevPost.title}
                <Underline className="ar-more-underline" />
              </span>
            </Link>
          ) : (
            <span />
          )}
          {nextPost && (
            <Link href={`/${nextPost.slug}`} className="ar-more-link ar-more-next">
              <span className="ar-more-label">
                Later
                <ArrowIcon className="ar-more-icon" />
              </span>
              <span className="ar-more-title">
                {nextPost.title}
                <Underline className="ar-more-underline" />
              </span>
            </Link>
          )}
        </nav>
      )}

      <Link href="/" className="ar-all">
        <ArrowIcon className="ar-all-icon" />
        All writing
      </Link>
    </footer>
  );
};

export default PostFooter;
