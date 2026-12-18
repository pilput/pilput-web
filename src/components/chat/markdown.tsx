"use client";

import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatLanguageLabel, highlightCode } from "@/lib/code-highlight";

interface MarkdownProps {
  content: string;
  className?: string;
  isStreaming?: boolean;
}

// Type for code block props
interface CodeBlockProps extends React.HTMLAttributes<HTMLElement> {
  node?: unknown;
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
}

// Type for blockquote props
interface BlockquoteProps
  extends React.BlockquoteHTMLAttributes<HTMLQuoteElement> {
  children?: React.ReactNode;
}

// Type for table props
interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  children?: React.ReactNode;
}

// Type for table cell props
interface TableCellProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  children?: React.ReactNode;
}

// Type for link props
interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  children?: React.ReactNode;
}

// Type for heading props
interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  node?: unknown;
  children?: React.ReactNode;
}

// Type for image props
interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  children?: React.ReactNode;
}

// Copy button component for code blocks
const CopyButton = ({
  code,
  className,
}: {
  code: string;
  className?: string;
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        "absolute right-2 top-2 h-7 w-7 rounded-md opacity-0 transition-opacity group-hover:opacity-100",
        className
      )}
      onClick={copyToClipboard}
      aria-label="Copy code to clipboard"
    >
      {copied ? (
        <Check className="h-4 w-4 text-green-500" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </Button>
  );
};

export function Markdown({ content, className, isStreaming }: MarkdownProps) {
  return (
    <div className={cn("prose dark:prose-invert max-w-none", isStreaming && "is-generating", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Customize headings
          h1: ({
            node,
            children,
            ...props
          }: React.HTMLAttributes<HTMLHeadingElement> & { node?: unknown }) => (
            <h1 className="text-3xl font-bold my-4" {...props}>
              {children}
            </h1>
          ),
          h2: ({
            node,
            children,
            ...props
          }: React.HTMLAttributes<HTMLHeadingElement> & { node?: unknown }) => (
            <h2 className="text-2xl font-bold my-3" {...props}>
              {children}
            </h2>
          ),
          h3: ({
            node,
            children,
            ...props
          }: React.HTMLAttributes<HTMLHeadingElement> & { node?: unknown }) => (
            <h3 className="text-xl font-semibold my-2" {...props}>
              {children}
            </h3>
          ),
          h4: ({
            node,
            children,
            ...props
          }: React.HTMLAttributes<HTMLHeadingElement> & { node?: unknown }) => (
            <h4 className="text-lg font-semibold my-2" {...props}>
              {children}
            </h4>
          ),
          h5: ({
            node,
            children,
            ...props
          }: React.HTMLAttributes<HTMLHeadingElement> & { node?: unknown }) => (
            <h5 className="text-base font-medium my-1" {...props}>
              {children}
            </h5>
          ),
          h6: ({
            node,
            children,
            ...props
          }: React.HTMLAttributes<HTMLHeadingElement> & { node?: unknown }) => (
            <h6 className="text-sm font-medium my-1" {...props}>
              {children}
            </h6>
          ),
          // The `code` renderer below emits its own <pre> shell
          pre: ({ children }) => <>{children}</>,
          // Customize code blocks
          code: ({
            node,
            inline,
            className,
            children,
            ...props
          }: CodeBlockProps) => {
            const match = /language-([\w+-]+)/.exec(className || "");
            const rawLang = match ? match[1] : "";
            const code = String(children).replace(/\n$/, "");

            // react-markdown >= 9 no longer passes `inline`; fenced blocks
            // always carry a `language-*` class or span multiple lines.
            if (inline ?? (!match && !String(children).includes("\n"))) {
              return (
                <code className="bg-muted rounded px-1.5 text-sm font-mono">
                  {children}
                </code>
              );
            }

            const highlighted = highlightCode(code, rawLang);
            const label = formatLanguageLabel(highlighted.language, rawLang);

            return (
              <div className="group relative my-4 rounded-md bg-[#161b22] border border-[#30363d] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-[#30363d]">
                  <span className="text-xs text-[#8b949e] font-mono uppercase tracking-wide">
                    {label}
                  </span>
                  <CopyButton code={code} className="opacity-100! group-hover:opacity-100 transition-opacity" />
                </div>
                <pre className="overflow-x-auto p-4 text-sm leading-relaxed font-mono bg-transparent text-[#c9d1d9]">
                  <code
                    className={cn("hljs bg-transparent!", className)}
                    dangerouslySetInnerHTML={{ __html: highlighted.html }}
                  />
                </pre>
              </div>
            );
          },
          // Customize blockquotes
          blockquote: ({ children, ...props }: BlockquoteProps) => {
            return (
              <blockquote className="border-l-4 border-primary/50 bg-muted/30 pl-4 py-2 my-3 italic rounded-md transition-">
                {children}
              </blockquote>
            );
          },
          // Customize tables
          table: ({ children, ...props }: TableProps) => {
            return (
              <div className="my-6 overflow-x-auto rounded-lg border border-muted-foreground/10">
                <table className="w-full border-collapse text-sm">
                  {children}
                </table>
              </div>
            );
          },
          // Customize table cells
          th: ({ children, ...props }: TableCellProps) => {
            return (
              <th className="border px-4 py-2 text-left font-semibold bg-muted/60">
                {children}
              </th>
            );
          },
          td: ({ children, ...props }: TableCellProps) => {
            return <td className="border px-4 py-2 bg-background/80">{children}</td>;
          },
          // Customize links
          a: ({ children, ...props }: LinkProps) => {
            return (
              <a
                {...props}
                className="text-primary underline underline-offset-4 hover:text-primary-hover dark:hover:text-primary/80 transition-colors"
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            );
          },
          // Customize images
          img: (props: ImageProps) => {
            const { alt, src, className = "", ...rest } = props;
            return (
              <div className="my-6 overflow-hidden rounded-xl border border-muted-foreground/10 bg-background/80">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={alt}
                  className={`w-full h-auto object-contain max-h-[400px] transition-transform duration-300 hover:scale-105 ${className}`}
                  loading="lazy"
                  {...rest}
                />
                {alt && (
                  <p className="text-center text-xs text-muted-foreground mt-2 italic">
                    {alt}
                  </p>
                )}
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
