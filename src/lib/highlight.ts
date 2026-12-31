export type HighlightKind =
  | "comment"
  | "string"
  | "keyword"
  | "number"
  | "flowOp"
  | "operator"
  | "ident"
  | "plain";

export interface HighlightToken {
  kind: HighlightKind;
  text: string;
}

const ROT_KEYWORDS = new Set([
  "fn",
  "let",
  "var",
  "struct",
  "enum",
  "import",
  "if",
  "else",
  "while",
  "for",
  "in",
  "match",
  "raw",
  "return",
  "break",
  "continue",
  "print",
  "true",
  "false",
  "none",
  "as",
]);

/**
 * Zero-dependency monochrome tokenizer for Rot source code.
 * Preserves exact input characters so overlay spacing matches the textarea 1:1.
 */
export function tokenizeRot(src: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let i = 0;
  const n = src.length;

  const push = (kind: HighlightKind, text: string) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === kind) {
      prev.text += text;
    } else {
      tokens.push({ kind, text });
    }
  };

  while (i < n) {
    const ch = src[i];
    const next = src[i + 1] ?? "";

    // Whitespace
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
      let end = i + 1;
      while (
        end < n &&
        (src[end] === " " || src[end] === "\t" || src[end] === "\r" || src[end] === "\n")
      ) {
        end++;
      }
      push("plain", src.slice(i, end));
      i = end;
      continue;
    }

    // Line comment
    if (ch === "/" && next === "/") {
      let end = i + 2;
      while (end < n && src[end] !== "\n") {
        end++;
      }
      push("comment", src.slice(i, end));
      i = end;
      continue;
    }

    // Block comment
    if (ch === "/" && next === "*") {
      let end = i + 2;
      while (end < n && !(src[end] === "*" && src[end + 1] === "/")) {
        end++;
      }
      if (end < n) end += 2;
      push("comment", src.slice(i, end));
      i = end;
      continue;
    }

    // String literal (supports escapes and {interpolation} braces)
    if (ch === '"') {
      let end = i + 1;
      let braceDepth = 0;
      while (end < n && !(src[end] === '"' && braceDepth === 0)) {
        if (src[end] === "\\") {
          end += end + 1 < n ? 2 : 1;
          continue;
        }
        if (src[end] === "{") braceDepth++;
        else if (src[end] === "}" && braceDepth > 0) braceDepth--;
        end++;
      }
      if (end < n && src[end] === '"') end++;
      push("string", src.slice(i, end));
      i = end;
      continue;
    }

    // Numeric literal
    if (ch >= "0" && ch <= "9") {
      let end = i + 1;
      while (end < n && src[end] >= "0" && src[end] <= "9") end++;
      if (src[end] === "." && src[end + 1] >= "0" && src[end + 1] <= "9") {
        end++;
        while (end < n && src[end] >= "0" && src[end] <= "9") end++;
      }
      push("number", src.slice(i, end));
      i = end;
      continue;
    }

    // Identifiers and keywords
    if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_") {
      let end = i + 1;
      while (
        end < n &&
        ((src[end] >= "a" && src[end] <= "z") ||
          (src[end] >= "A" && src[end] <= "Z") ||
          (src[end] >= "0" && src[end] <= "9") ||
          src[end] === "_")
      ) {
        end++;
      }
      const word = src.slice(i, end);
      push(ROT_KEYWORDS.has(word) ? "keyword" : "ident", word);
      i = end;
      continue;
    }

    // Signature Flow operators: |> and =>
    if ((ch === "|" && next === ">") || (ch === "=" && next === ">")) {
      push("flowOp", src.slice(i, i + 2));
      i += 2;
      continue;
    }

    // Other multi-char operators
    const three = src.slice(i, i + 3);
    if (three === "..=") {
      push("operator", three);
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (
      two === "==" ||
      two === "!=" ||
      two === "<=" ||
      two === ">=" ||
      two === "&&" ||
      two === "||" ||
      two === "??" ||
      two === "->" ||
      two === ".."
    ) {
      push("operator", two);
      i += 2;
      continue;
    }

    // Single-char operators & punctuation
    if ("+-*/%<>=!(){}[],:.;?".includes(ch)) {
      push("operator", ch);
      i++;
      continue;
    }

    push("plain", ch);
    i++;
  }

  return tokens;
}

export const HIGHLIGHT_CLASSES: Record<HighlightKind, string> = {
  comment: "italic text-[#52525b]",
  string: "text-[#a1a1aa]",
  keyword: "font-semibold text-white",
  number: "text-[#e4e4e7]",
  flowOp: "font-semibold text-white",
  operator: "text-[#a1a1aa]",
  ident: "text-[#d4d4d8]",
  plain: "text-[#d4d4d8]",
};
