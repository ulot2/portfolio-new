"use client";

import React, { useMemo, useState } from "react";
import { CopyIcon, TickIcon } from "./ink";

interface CodeBlockProps {
  children?: React.ReactNode;
  className?: string;
  filename?: string;
}

type TokenKind =
  | "plain"
  | "comment"
  | "string"
  | "keyword"
  | "fn"
  | "tag"
  | "type"
  | "number"
  | "attr"
  | "punct";

interface Token {
  kind: TokenKind;
  value: string;
}

const KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "of",
  "in",
  "export",
  "import",
  "from",
  "default",
  "async",
  "await",
  "type",
  "interface",
  "extends",
  "implements",
  "new",
  "try",
  "catch",
  "finally",
  "throw",
  "switch",
  "case",
  "break",
  "continue",
  "typeof",
  "keyof",
  "as",
  "true",
  "false",
  "null",
  "undefined",
  "void",
]);

const CODE_LANGS = new Set(["ts", "tsx", "typescript", "js", "jsx", "javascript", "json"]);
const FILE_COMMENT_RE = /^\/\/\s*([\w./@[\]-]+\.[a-z0-9]+)\s*$/i;

function extractText(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement(node) && (node.props as { children?: React.ReactNode })?.children) {
    return extractText((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

function tokenizeLine(line: string, inBlockComment: boolean): { tokens: Token[]; inBlockComment: boolean } {
  const tokens: Token[] = [];
  let i = 0;
  let block = inBlockComment;

  const push = (kind: TokenKind, value: string) => {
    if (!value) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === kind) prev.value += value;
    else tokens.push({ kind, value });
  };

  while (i < line.length) {
    if (block) {
      const end = line.indexOf("*/", i);
      if (end === -1) {
        push("comment", line.slice(i));
        i = line.length;
      } else {
        push("comment", line.slice(i, end + 2));
        i = end + 2;
        block = false;
      }
      continue;
    }

    const ch = line[i];
    const next = line[i + 1];

    // Single-line comment
    if (ch === "/" && next === "/") {
      push("comment", line.slice(i));
      break;
    }

    // Block comment (including JSX {/* ... */})
    if (ch === "/" && next === "*") {
      const end = line.indexOf("*/", i + 2);
      if (end === -1) {
        push("comment", line.slice(i));
        block = true;
        break;
      }
      push("comment", line.slice(i, end + 2));
      i = end + 2;
      continue;
    }

    // Strings & template literals
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === "\\") {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      push("string", line.slice(i, j));
      i = j;
      continue;
    }

    // JSX opening / closing tags: <Message, </Message>, <div
    if (ch === "<") {
      const tagMatch = /^<(\/?)([A-Za-z][A-Za-z0-9._-]*)/.exec(line.slice(i));
      if (tagMatch) {
        push("punct", `<${tagMatch[1]}`);
        push("tag", tagMatch[2]);
        i += tagMatch[0].length;
        continue;
      }
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_$]/.test(line[i - 1]))) {
      const numMatch = /^\d[\d_]*(?:\.\d+)?/.exec(line.slice(i));
      if (numMatch) {
        push("number", numMatch[0]);
        i += numMatch[0].length;
        continue;
      }
    }

    // Identifiers, keywords, functions, properties, constants/types
    if (/[A-Za-z_$]/.test(ch)) {
      const idMatch = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(line.slice(i));
      if (idMatch) {
        const word = idMatch[0];
        const after = line.slice(i + word.length);
        const before = line.slice(0, i);

        if (KEYWORDS.has(word)) {
          push("keyword", word);
        } else if (/^\s*\(/.test(after)) {
          push("fn", word);
        } else if (/^[A-Z][A-Z0-9_]{2,}$/.test(word) || /^[A-Z][A-Za-z0-9]*$/.test(word)) {
          push("type", word);
        } else if (/^\s*=(?!=)/.test(after) && /<[A-Za-z]/.test(before)) {
          push("attr", word);
        } else if (/^\s*:/.test(after) && !/\?\s*$/.test(before)) {
          push("attr", word);
        } else {
          push("plain", word);
        }

        i += word.length;
        continue;
      }
    }

    // Punctuation
    if (/[{}()[\].,;:=>?+\-*/&|!]/.test(ch)) {
      push("punct", ch);
      i++;
      continue;
    }

    push("plain", ch);
    i++;
  }

  return { tokens, inBlockComment: block };
}

function tokenizeCode(code: string, language: string): Token[][] {
  const lines = code.split(/\r?\n/);
  if (!CODE_LANGS.has(language.toLowerCase())) {
    return lines.map((line) => [{ kind: "plain", value: line }]);
  }

  let inBlockComment = false;
  return lines.map((line) => {
    const res = tokenizeLine(line, inBlockComment);
    inBlockComment = res.inBlockComment;
    return res.tokens;
  });
}

export const CodeBlock = ({ children, className, filename }: CodeBlockProps) => {
  const [copied, setCopied] = useState(false);

  const rawText = useMemo(() => extractText(children).replace(/^\r?\n/, "").trimEnd(), [children]);

  const match = /language-(\w+)/.exec(className || "");
  const language = match ? match[1] : filename ? filename.split(".").pop() || "code" : "code";

  // Hoist a leading `// path/to/file.ts` comment into the header bar.
  const { displayFilename, codeText } = useMemo(() => {
    if (filename) {
      return { displayFilename: filename, codeText: rawText };
    }
    const lines = rawText.split(/\r?\n/);
    const firstMatch = lines.length > 1 ? FILE_COMMENT_RE.exec(lines[0].trim()) : null;
    if (firstMatch) {
      return {
        displayFilename: firstMatch[1],
        codeText: lines.slice(1).join("\n").replace(/^\r?\n/, ""),
      };
    }
    return { displayFilename: null, codeText: rawText };
  }, [filename, rawText]);

  const tokenizedLines = useMemo(() => tokenizeCode(codeText, language), [codeText, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <div className="code-block-meta">
          <span className="code-block-dot" aria-hidden="true" />
          {displayFilename ? (
            <>
              <span className="code-block-filename">{displayFilename}</span>
              <span className="code-block-lang">{language}</span>
            </>
          ) : (
            <span className="code-block-lang">{language}</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="code-copy-btn"
          aria-label="Copy code to clipboard"
          title="Copy code"
        >
          {copied ? (
            <span className="copy-status copied">
              <TickIcon className="copy-icon" />
              <span>Copied</span>
            </span>
          ) : (
            <span className="copy-status">
              <CopyIcon className="copy-icon" />
              <span>Copy</span>
            </span>
          )}
        </button>
      </div>
      <div className="code-block-content">
        <pre className={className}>
          <code>
            {tokenizedLines.map((tokens, lineIndex) => (
              <span key={lineIndex} className="code-line">
                <span className="code-line-no" aria-hidden="true">
                  {lineIndex + 1}
                </span>
                <span className="code-line-code">
                  {tokens.length === 0 ? (
                    "\n"
                  ) : (
                    tokens.map((token, tokenIndex) =>
                      token.kind === "plain" ? (
                        <React.Fragment key={tokenIndex}>{token.value}</React.Fragment>
                      ) : (
                        <span key={tokenIndex} className={`tok-${token.kind}`}>
                          {token.value}
                        </span>
                      ),
                    )
                  )}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
};

export default CodeBlock;
