"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { pageUrlError } from "@/lib/utils/pageDetection";

// Page detection, URL mode: the pages this article is about. Matched EXACTLY
// by the BE, so a URL is stored as typed (only the outer spaces go).

interface ArticlePageUrlsFieldProps {
  urls: string[];
  onChange: (urls: string[]) => void;
  readOnly?: boolean;
  /** A URL the BE refused because another article already has it. */
  conflict?: { value: string; articleTitle: string } | null;
}

export function ArticlePageUrlsField({ urls, onChange, readOnly, conflict }: ArticlePageUrlsFieldProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    if (!draft.trim()) {
      setError(null);
      return;
    }
    const problem = pageUrlError(draft, urls);
    setError(problem);
    if (problem) return;
    onChange([...urls, draft.trim()]);
    setDraft("");
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-600">
        Page URLs <span className="font-normal text-gray-400">(optional)</span>
      </label>
      <p className="mb-2 text-[12px] text-gray-500">
        The full address of this product or service page, exactly as visitors see it in the browser. Add each
        version they open (for example with and without <code>?utm_source=…</code>). One URL can belong to one
        article only.
      </p>

      {urls.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {urls.map((url) => {
            const taken = conflict?.value === url;
            return (
              <span
                key={url}
                className={`inline-flex max-w-full items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[12px] ${
                  taken ? "border-red-300 bg-red-50 text-red-700" : "border-gray-200 bg-gray-50 text-gray-700"
                }`}
              >
                <span className="break-all">{url}</span>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => onChange(urls.filter((u) => u !== url))}
                    aria-label={`Remove ${url}`}
                    className="shrink-0 text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}

      {conflict && (
        <p className="mb-2 text-[12px] text-red-600">
          This URL is already used on the article &ldquo;{conflict.articleTitle}&rdquo;. Remove it here or there.
        </p>
      )}

      {!readOnly && (
        <>
          <input
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            onBlur={add}
            inputMode="url"
            placeholder="https://example.com/products/product-a and press Enter"
            className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-[13px] outline-none focus:border-[#5479EE] ${
              error ? "border-red-300" : "border-gray-200"
            }`}
          />
          {error && <p className="mt-1 text-[12px] text-red-600">{error}</p>}
        </>
      )}
    </div>
  );
}
