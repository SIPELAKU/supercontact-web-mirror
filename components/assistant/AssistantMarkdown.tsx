"use client";

import Link from "next/link";
import Markdown, { type Components } from "react-markdown";
import { isAppLink } from "@/lib/utils/assistantChat";

const LINK = "font-medium text-[#5479EE] underline underline-offset-2 dark:text-[var(--dk-accent)]";

interface AssistantMarkdownProps {
  children: string;
  onNavigate: () => void;
}

/**
 * An answer (Markdown). react-markdown makes React elements, never HTML, and
 * drops unsafe links. Images are left out as well: the text can repeat what a
 * contact's name says, and an image would load from any address it holds.
 */
export const AssistantMarkdown = ({ children, onNavigate }: AssistantMarkdownProps) => {
  const title: Components["h1"] = ({ children: content }) => <p className="font-semibold">{content}</p>;
  const components: Components = {
    // A single line break in the answer is meant as one.
    p: ({ children: content }) => <p className="whitespace-pre-line">{content}</p>,
    ul: ({ children: content }) => <ul className="list-disc space-y-1 pl-5">{content}</ul>,
    ol: ({ children: content, start }) => (
      <ol start={start} className="list-decimal space-y-1 pl-5">
        {content}
      </ol>
    ),
    h1: title,
    h2: title,
    h3: title,
    h4: title,
    h5: title,
    h6: title,
    code: ({ children: content }) => (
      <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[12px]">{content}</code>
    ),
    pre: ({ children: content }) => <pre className="overflow-x-auto whitespace-pre-wrap">{content}</pre>,
    a: ({ href, children: content }) =>
      isAppLink(href) ? (
        <Link href={href} onClick={onNavigate} className={LINK}>
          {content}
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
          {content}
        </a>
      ),
  };

  return (
    <div className="space-y-2 break-words">
      <Markdown disallowedElements={["img"]} components={components}>
        {children}
      </Markdown>
    </div>
  );
};
