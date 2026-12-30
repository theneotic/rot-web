export interface CompileResult {
  ok: boolean;
  js: string;
  c: string;
  output: string;
  error?: string;
  durationMs: number;
}

type TokKind =
  | "kw"
  | "id"
  | "num"
  | "str"
  | "op"
  | "punct"
  | "eof";

interface Tok {
  kind: TokKind;
  val: string;
  line: number;
  col: number;
}

const KEYWORDS = new Set([
  "fn", "let", "var", "struct", "enum", "import", "if", "else", "while",
  "for", "in", "return", "break", "continue", "print", "true", "false",
  "none", "as", "raw",
]);

function lex(src: string): Tok[] {
  const tokens: Tok[] = [];
  let i = 0;
  let line = 1;
  let col = 1;

  const peek = (o = 0) => src[i + o] ?? "";
  const adv = () => {
    const ch = src[i++] ?? "";
    if (ch === "\n") {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };

  while (i < src.length) {
    const c = peek();
    if (c === " " || c === "\t" || c === "\r" || c === "\n") {
      adv();
      continue;
    }
    if (c === "/" && peek(1) === "/") {
      while (i < src.length && peek() !== "\n") adv();
      continue;
    }
    if (c === "/" && peek(1) === "*") {
      adv();
      adv();
      while (i < src.length && !(peek() === "*" && peek(1) === "/")) adv();
      if (i < src.length) {
        adv();
        adv();
      }
      continue;
    }

    const startLine = line;
    const startCol = col;

    if (c === '"') {
      adv();
      let s = "";
      let braceDepth = 0;
      while (i < src.length && !(peek() === '"' && braceDepth === 0)) {
        const ch = adv();
        if (ch === "\\") {
          const esc = adv();
          if (esc === "n") s += "\n";
          else if (esc === "t") s += "\t";
          else if (esc === "r") s += "\r";
          else s += esc;
          continue;
        }
        if (ch === "{") braceDepth++;
        if (ch === "}" && braceDepth > 0) braceDepth--;
        s += ch;
      }
      if (peek() !== '"') {
        throw new Error(`LexError:${startLine}:${startCol}: Unterminated string literal`);
      }
      adv();
      tokens.push({ kind: "str", val: s, line: startLine, col: startCol });
      continue;
    }

    if (/[0-9]/.test(c)) {
      let n = "";
      while (/[0-9]/.test(peek())) n += adv();
      if (peek() === "." && /[0-9]/.test(peek(1))) {
        n += adv();
        while (/[0-9]/.test(peek())) n += adv();
      }
      tokens.push({ kind: "num", val: n, line: startLine, col: startCol });
      continue;
    }

    if (/[a-zA-Z_]/.test(c)) {
      let id = "";
      while (/[a-zA-Z0-9_]/.test(peek())) id += adv();
      tokens.push({
        kind: KEYWORDS.has(id) ? "kw" : "id",
        val: id,
        line: startLine,
        col: startCol,
      });
      continue;
    }

    const three = c + peek(1) + peek(2);
    if (three === "..=") {
      adv(); adv(); adv();
      tokens.push({ kind: "op", val: "..=", line: startLine, col: startCol });
      continue;
    }
    const two = c + peek(1);
    if (["==", "!=", "<=", ">=", "&&", "||", "??", "->", "..", "=>", "|>"].includes(two)) {
      adv(); adv();
      tokens.push({ kind: "op", val: two, line: startLine, col: startCol });
      continue;
    }
    if ("+-*/%<>=!".includes(c)) {
      adv();
      tokens.push({ kind: "op", val: c, line: startLine, col: startCol });
      continue;
    }
    if ("(){}[],:.;?".includes(c)) {
      adv();
      tokens.push({ kind: "punct", val: c, line: startLine, col: startCol });
      continue;
    }
    throw new Error(`LexError:${startLine}:${startCol}: Unexpected character '${c}'`);
  }

  tokens.push({ kind: "eof", val: "", line, col });
  return tokens;
}

function escapeJsStr(s: string): string {
  return JSON.stringify(s);
}

function compileInterpolatedString(
  raw: string,
  asyncMode = false,
  userFns?: Set<string>,
): { js: string; c: string } {
  if (!raw.includes("{")) {
    return { js: escapeJsStr(raw), c: escapeJsStr(raw) };
  }
  const parts: string[] = [];
  let i = 0;
  let lit = "";
  while (i < raw.length) {
    if (raw[i] === "{") {
      if (lit) {
        parts.push(escapeJsStr(lit));
        lit = "";
      }
      i++;
      let depth = 1;
      let expr = "";
      while (i < raw.length && depth > 0) {
        if (raw[i] === "{") depth++;
        else if (raw[i] === "}") depth--;
        if (depth > 0) expr += raw[i];
        i++;
      }
      const subTokens = lex(expr);
      const sub = new Compiler(subTokens, asyncMode, userFns);
      parts.push(`String(${sub.parseExpr()})`);
    } else {
      lit += raw[i++];
    }
  }
  if (lit) parts.push(escapeJsStr(lit));
  return { js: `(${parts.join(" + ")})`, c: escapeJsStr(raw) };
}

function collectUserFns(tokens: Tok[]): Set<string> {
  const fns = new Set<string>();
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i].kind === "kw" && tokens[i].val === "fn" && tokens[i + 1].kind === "id") {
      fns.add(tokens[i + 1].val);
    }
  }
  return fns;
}

class Compiler {
  pos = 0;
  structs = new Map<string, string[]>();
  cLines: string[] = [];
  declaredVars = new Set<string>();
  userFns: Set<string>;

  constructor(
    private tokens: Tok[],
    private asyncMode = false,
    userFns?: Set<string>,
  ) {
    this.userFns = userFns ?? collectUserFns(tokens);
  }

  peek(o = 0): Tok {
    return this.tokens[Math.min(this.pos + o, this.tokens.length - 1)];
  }
  adv(): Tok {
    return this.tokens[this.pos++];
  }
  match(val: string, kind?: TokKind): boolean {
    const t = this.peek();
    if (t.val === val && (kind ? t.kind === kind : t.kind !== "str")) {
      this.adv();
      return true;
    }
    return false;
  }
  expect(val: string): Tok {
    const t = this.peek();
    if (t.val !== val || t.kind === "str") {
      throw new Error(`ParseError:${t.line}:${t.col}: Expected '${val}', found '${t.val || "EOF"}'`);
    }
    return this.adv();
  }

  skipType(): string {
    let t = "";
    if (this.peek().kind === "id" || this.peek().kind === "kw") {
      t += this.adv().val;
      if (this.match("<")) {
        t += "<";
        let depth = 1;
        while (depth > 0 && this.peek().kind !== "eof") {
          const x = this.adv().val;
          if (x === "<") depth++;
          if (x === ">") depth--;
          t += x;
        }
      }
    }
    while (this.match("[")) {
      this.expect("]");
      t += "[]";
    }
    if (this.match("?")) t += "?";
    return t;
  }

  parseProgram(): { js: string; c: string } {
    const jsOut: string[] = [];
    const topJs: string[] = [];
    const topC: string[] = [];
    let hasMain = false;
    this.cLines.push("#include <stdio.h>", "#include <stdlib.h>", "#include <stdint.h>", "#include <stdbool.h>", "#include <math.h>", "");

    while (this.peek().kind !== "eof") {
      if (this.peek().val === "struct") {
        jsOut.push(this.parseStruct());
      } else if (this.peek().val === "fn") {
        if (this.peek(1).val === "main") hasMain = true;
        jsOut.push(this.parseFunc());
      } else if (this.peek().val === "import") {
        this.adv();
        if (this.peek().kind === "str") this.adv();
      } else {
        const s = this.parseStmt(1);
        topJs.push(s.js);
        topC.push("    " + s.c);
      }
    }

    if (topC.length > 0 && !hasMain) {
      this.cLines.push(`int main(void) {\n${topC.join("\n")}\n    return 0;\n}`, "");
    }

    const runtime = this.asyncMode
      ? `const __out = [];
const print = (x) => { const s = String(x); __out.push(s); __print(s); };
const eprint = (x) => { const s = "[stderr] " + String(x); __out.push(s); __print(s); };
const len = (x) => x == null ? 0 : x.length;
const push = (xs, v) => { xs.push(v); };
const pop = (xs) => xs.pop();
const math_sqrt = Math.sqrt;
const math_sin = Math.sin;
const math_cos = Math.cos;
const math_abs = Math.abs;
const math_floor = Math.floor;
const math_pow = Math.pow;
const math_min = Math.min;
const math_max = Math.max;
const time_ms = () => Date.now();
const thread_id = () => 0;
const thread_cpu_count = () => (typeof navigator !== "undefined" && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 1;
const str_starts_with = (s, p) => String(s).startsWith(String(p));
const str_slice = (s, a, b) => String(s).slice(a, b);
const str_char_at = (s, i) => (i < 0 || i >= s.length) ? -1 : s.charCodeAt(i);
const int_to_str = (n) => String(n);
const float_to_str = (n) => String(n);
const str_to_i32 = (s) => parseInt(s, 10) || 0;
const str_to_f64 = (s) => parseFloat(s) || 0;
const map_new = () => new Map();
const map_set = (m, k, v) => m.set(k, v);
const map_get = (m, k) => m.has(k) ? m.get(k) : null;
const map_has = (m, k) => m.has(k);
const map_remove = (m, k) => m.delete(k);
const map_keys = (m) => Array.from(m.keys());
const num = str_to_f64;
const int = str_to_i32;
const sqrt = math_sqrt;
const abs = math_abs;
const floor = math_floor;
const sin = math_sin;
const cos = math_cos;
const pow = math_pow;
const min = math_min;
const max = math_max;
`
      : `const __out = [];
let __stdinIdx = 0;
const print = (x) => __out.push(String(x));
const eprint = (x) => __out.push("[stderr] " + String(x));
const input = (prompt = "") => {
  const p = String(prompt ?? "");
  const val = (typeof __stdin !== "undefined" && __stdinIdx < __stdin.length)
    ? String(__stdin[__stdinIdx++])
    : "";
  __out.push(p + val);
  return val;
};
const len = (x) => x == null ? 0 : x.length;
const push = (xs, v) => { xs.push(v); };
const pop = (xs) => xs.pop();
const math_sqrt = Math.sqrt;
const math_sin = Math.sin;
const math_cos = Math.cos;
const math_abs = Math.abs;
const math_floor = Math.floor;
const math_pow = Math.pow;
const math_min = Math.min;
const math_max = Math.max;
const time_ms = () => Date.now();
const thread_id = () => 0;
const thread_cpu_count = () => (typeof navigator !== "undefined" && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 1;
const str_starts_with = (s, p) => String(s).startsWith(String(p));
const str_slice = (s, a, b) => String(s).slice(a, b);
const str_char_at = (s, i) => (i < 0 || i >= s.length) ? -1 : s.charCodeAt(i);
const int_to_str = (n) => String(n);
const float_to_str = (n) => String(n);
const str_to_i32 = (s) => parseInt(s, 10) || 0;
const str_to_f64 = (s) => parseFloat(s) || 0;
const map_new = () => new Map();
const map_set = (m, k, v) => m.set(k, v);
const map_get = (m, k) => m.has(k) ? m.get(k) : null;
const map_has = (m, k) => m.has(k);
const map_remove = (m, k) => m.delete(k);
const map_keys = (m) => Array.from(m.keys());
const num = str_to_f64;
const int = str_to_i32;
const sqrt = math_sqrt;
const abs = math_abs;
const floor = math_floor;
const sin = math_sin;
const cos = math_cos;
const pow = math_pow;
const min = math_min;
const max = math_max;
`;

    const topBlock = topJs.length > 0 ? `\n${topJs.join("\n")}\n` : "";
    const jsBody = this.asyncMode
      ? `${runtime}\nreturn await (async () => {\n${jsOut.join("\n\n")}\n\nif (typeof main === "function") await main();${topBlock}\nreturn __out.join("\\n");\n})();`
      : `${runtime}\n${jsOut.join("\n\n")}\n\nif (typeof main === "function") main();${topBlock}\nreturn __out.join("\\n");`;
    return {
      js: jsBody,
      c: this.cLines.join("\n"),
    };
  }

  parseStruct(): string {
    this.expect("struct");
    const name = this.adv().val;
    this.expect("{");
    const fields: string[] = [];
    const cFields: string[] = [];
    while (!this.match("}")) {
      if (this.peek().kind === "eof") throw new Error("ParseError: Unterminated struct");
      const fname = this.adv().val;
      this.expect(":");
      const fty = this.skipType();
      fields.push(fname);
      cFields.push(`    ${mapCType(fty)} ${fname};`);
      this.match(",");
    }
    this.structs.set(name, fields);
    this.cLines.push(`typedef struct {\n${cFields.join("\n")}\n} ${name};`, "");
    return `function ${name}(${fields.join(", ")}) { return { ${fields.map((f) => `${f}: ${f}`).join(", ")} }; }`;
  }

  parseFunc(): string {
    this.expect("fn");
    const name = this.adv().val;
    this.expect("(");
    const params: string[] = [];
    const cParams: string[] = [];
    while (!this.match(")")) {
      const p = this.adv().val;
      let pty = "i32";
      if (this.match(":")) pty = this.skipType();
      params.push(p);
      cParams.push(`${mapCType(pty)} ${p}`);
      this.match(",");
    }
    let retTy = "void";
    if (this.match("->")) retTy = this.skipType();
    const prevVars = this.declaredVars;
    this.declaredVars = new Set(params);
    const { js, c } = this.parseBlock(1);
    this.declaredVars = prevVars;
    if (name === "main") {
      this.cLines.push(`int main(void) {\n${c}\n    return 0;\n}`, "");
    } else {
      this.cLines.push(`${mapCType(retTy)} ${name}(${cParams.join(", ") || "void"}) {\n${c}\n}`, "");
    }
    return `${this.asyncMode ? "async " : ""}function ${name}(${params.join(", ")}) {\n${js}\n}`;
  }

  parseBlock(indent: number): { js: string; c: string } {
    this.expect("{");
    const pad = "    ".repeat(indent);
    const jsLines: string[] = [];
    const cLines: string[] = [];
    while (!this.match("}")) {
      if (this.peek().kind === "eof") {
        throw new Error(`ParseError:${this.peek().line}:${this.peek().col}: Expected '}'`);
      }
      const s = this.parseStmt(indent);
      jsLines.push(pad + s.js);
      cLines.push(pad + s.c);
    }
    return { js: jsLines.join("\n"), c: cLines.join("\n") };
  }

  parseBody(indent: number): { js: string; c: string } {
    if (this.match("=>", "op")) {
      const pad = "    ".repeat(indent);
      const s = this.parseStmt(indent);
      return { js: pad + s.js, c: pad + s.c };
    }
    return this.parseBlock(indent);
  }

  parseStmt(indent: number): { js: string; c: string } {
    const t = this.peek();
    if (t.val === "let" || t.val === "var") {
      const kw = this.adv().val;
      const jsParts: string[] = [];
      const cParts: string[] = [];
      do {
        const name = this.adv().val;
        let ann = "";
        if (this.match(":")) ann = this.skipType();
        this.expect("=");
        const expr = this.parseExpr();
        const cQual = kw === "let" ? "const " : "";
        const cType = ann ? mapCType(ann) : inferCType(expr);
        this.declaredVars.add(name);
        jsParts.push(`let ${name} = ${expr};`);
        cParts.push(`${cQual}${cType} ${name} = ${expr};`);
      } while (this.match(","));
      return {
        js: jsParts.join(" "),
        c: cParts.join(" "),
      };
    }
    if (t.val === "return") {
      this.adv();
      if (this.peek().val === "}" || this.peek().kind === "eof") {
        return { js: "return;", c: "return;" };
      }
      const expr = this.parseExpr();
      return { js: `return ${expr};`, c: `return ${expr};` };
    }
    if (t.val === "break") {
      this.adv();
      return { js: "break;", c: "break;" };
    }
    if (t.val === "continue") {
      this.adv();
      return { js: "continue;", c: "continue;" };
    }
    if (t.val === "print") {
      this.adv();
      this.expect("(");
      const expr = this.parseExpr();
      this.expect(")");
      return {
        js: this.asyncMode ? `__print(String(${expr}));` : `print(${expr});`,
        c: `printf("%s\\n", ${expr});`,
      };
    }
    if (t.val === "if") {
      this.adv();
      const cond = this.parseExpr();
      const thenB = this.parseBody(indent + 1);
      let js = `if (${cond}) {\n${thenB.js}\n${"    ".repeat(indent)}}`;
      let c = `if (${cond}) {\n${thenB.c}\n${"    ".repeat(indent)}}`;
      if (this.match("else")) {
        if (this.peek().val === "if") {
          const nested = this.parseStmt(indent);
          js += ` else ${nested.js}`;
          c += ` else ${nested.c}`;
        } else {
          const elseB = this.parseBody(indent + 1);
          js += ` else {\n${elseB.js}\n${"    ".repeat(indent)}}`;
          c += ` else {\n${elseB.c}\n${"    ".repeat(indent)}}`;
        }
      }
      return { js, c };
    }
    if (t.val === "while") {
      this.adv();
      const cond = this.parseExpr();
      const body = this.parseBody(indent + 1);
      const pad = "    ".repeat(indent);
      return {
        js: `while (${cond}) {\n${body.js}\n${pad}}`,
        c: `while (${cond}) {\n${body.c}\n${pad}}`,
      };
    }
    if (t.val === "for") {
      this.adv();
      const v = this.adv().val;
      this.expect("in");
      const start = this.parseExpr();
      const pad = "    ".repeat(indent);
      if (this.match("..")) {
        const end = this.parseExpr();
        const body = this.parseBody(indent + 1);
        return {
          js: `for (let ${v} = ${start}; ${v} < ${end}; ${v}++) {\n${body.js}\n${pad}}`,
          c: `for (int32_t ${v} = ${start}; ${v} < ${end}; ${v}++) {\n${body.c}\n${pad}}`,
        };
      }
      if (this.match("..=")) {
        const end = this.parseExpr();
        const body = this.parseBody(indent + 1);
        return {
          js: `for (let ${v} = ${start}; ${v} <= ${end}; ${v}++) {\n${body.js}\n${pad}}`,
          c: `for (int32_t ${v} = ${start}; ${v} <= ${end}; ${v}++) {\n${body.c}\n${pad}}`,
        };
      }
      const body = this.parseBody(indent + 1);
      return {
        js: `for (const ${v} of ${start}) {\n${body.js}\n${pad}}`,
        c: `/* for ${v} in ${start} */ {\n${body.c}\n${pad}}`,
      };
    }
    if (t.val === "raw") {
      this.adv();
      const body = this.parseBlock(indent + 1);
      return body;
    }

    const lhs = this.parseExpr();
    if (this.match("=")) {
      const jsParts: string[] = [];
      const cParts: string[] = [];
      const emitAssign = (target: string, rhs: string) => {
        const isSimpleIdent = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(target);
        if (isSimpleIdent && !this.declaredVars.has(target)) {
          this.declaredVars.add(target);
          jsParts.push(`let ${target} = ${rhs};`);
          cParts.push(`${inferCType(rhs)} ${target} = ${rhs};`);
        } else {
          jsParts.push(`${target} = ${rhs};`);
          cParts.push(`${target} = ${rhs};`);
        }
      };
      emitAssign(lhs, this.parseExpr());
      while (this.match(",")) {
        const nextLhs = this.parseExpr();
        this.expect("=");
        emitAssign(nextLhs, this.parseExpr());
      }
      return { js: jsParts.join(" "), c: cParts.join(" ") };
    }
    return { js: `${lhs};`, c: `${lhs};` };
  }

  parseExpr(): string {
    return this.parsePipe();
  }

  parsePipe(): string {
    let left = this.parseCoalesce();
    while (this.match("|>", "op")) {
      const t = this.peek();
      if (t.kind === "kw" && t.val === "print") {
        this.adv();
        if (this.match("(")) {
          const extraArgs: string[] = [];
          while (!this.match(")")) {
            if (this.peek().kind === "eof") {
              throw new Error(`ParseError:${this.peek().line}:${this.peek().col}: Expected ')'`);
            }
            extraArgs.push(this.parseExpr());
            this.match(",");
          }
          left = this.asyncMode
            ? `__print(String(${left}))`
            : `print(${[left, ...extraArgs].join(", ")})`;
        } else {
          left = this.asyncMode ? `__print(String(${left}))` : `print(${left})`;
        }
        continue;
      }
      if (t.kind !== "id") {
        throw new Error(`ParseError:${t.line}:${t.col}: Expected function after '|>', found '${t.val || "EOF"}'`);
      }
      let callee = this.adv().val;
      while (this.match(".")) {
        const prop = this.peek();
        if (prop.kind !== "id") {
          throw new Error(`ParseError:${prop.line}:${prop.col}: Expected identifier after '.', found '${prop.val || "EOF"}'`);
        }
        callee += "." + this.adv().val;
      }
      const args = [left];
      if (this.match("(")) {
        while (!this.match(")")) {
          if (this.peek().kind === "eof") {
            throw new Error(`ParseError:${this.peek().line}:${this.peek().col}: Expected ')'`);
          }
          args.push(this.parseExpr());
          this.match(",");
        }
      }
      if (this.asyncMode && callee === "input") {
        left = `(await __input(${args.join(", ")}))`;
      } else if (this.asyncMode && this.userFns.has(callee)) {
        left = `(await ${callee}(${args.join(", ")}))`;
      } else {
        left = `${callee}(${args.join(", ")})`;
      }
    }
    return left;
  }

  parseCoalesce(): string {
    let left = this.parseOr();
    while (this.match("??")) {
      left = `(${left} ?? ${this.parseOr()})`;
    }
    return left;
  }

  parseOr(): string {
    let left = this.parseAnd();
    while (this.match("||")) {
      left = `(${left} || ${this.parseAnd()})`;
    }
    return left;
  }

  parseAnd(): string {
    let left = this.parseCmp();
    while (this.match("&&")) {
      left = `(${left} && ${this.parseCmp()})`;
    }
    return left;
  }

  parseCmp(): string {
    let left = this.parseAdd();
    while (this.peek().kind === "op" && ["==", "!=", "<", "<=", ">", ">="].includes(this.peek().val)) {
      const op = this.adv().val;
      const jsOp = op === "==" ? "===" : op === "!=" ? "!==" : op;
      left = `(${left} ${jsOp} ${this.parseAdd()})`;
    }
    return left;
  }

  parseAdd(): string {
    let left = this.parseMul();
    while (this.peek().kind === "op" && (this.peek().val === "+" || this.peek().val === "-")) {
      const op = this.adv().val;
      left = `(${left} ${op} ${this.parseMul()})`;
    }
    return left;
  }

  parseMul(): string {
    let left = this.parseCast();
    while (this.peek().kind === "op" && ["*", "/", "%"].includes(this.peek().val)) {
      const op = this.adv().val;
      left = `(${left} ${op} ${this.parseCast()})`;
    }
    return left;
  }

  parseCast(): string {
    let expr = this.parseUnary();
    while (this.match("as")) {
      const target = this.skipType();
      if (target === "i32" || target === "i64") {
        expr = `Math.trunc(${expr})`;
      } else if (target === "f32" || target === "f64") {
        expr = `Number(${expr})`;
      }
    }
    return expr;
  }

  parseUnary(): string {
    if (this.match("-")) return `(-${this.parseUnary()})`;
    if (this.match("!")) return `(!${this.parseUnary()})`;
    return this.parsePostfix();
  }

  parsePostfix(): string {
    let expr = this.parsePrimary();
    for (;;) {
      if (this.match("(")) {
        const args: string[] = [];
        while (!this.match(")")) {
          args.push(this.parseExpr());
          this.match(",");
        }
        if (this.asyncMode && expr === "input") {
          expr = `(await __input(${args.join(", ")}))`;
        } else if (this.asyncMode && this.userFns.has(expr)) {
          expr = `(await ${expr}(${args.join(", ")}))`;
        } else {
          expr = `${expr}(${args.join(", ")})`;
        }
      } else if (this.match(".")) {
        const prop = this.adv().val;
        expr = `${expr}.${prop}`;
      } else if (this.match("[")) {
        const idx = this.parseExpr();
        this.expect("]");
        expr = `${expr}[${idx}]`;
      } else {
        break;
      }
    }
    return expr;
  }

  parsePrimary(): string {
    const t = this.peek();
    if (t.kind === "num") {
      this.adv();
      return t.val;
    }
    if (t.kind === "str") {
      this.adv();
      return compileInterpolatedString(t.val, this.asyncMode, this.userFns).js;
    }
    if (t.val === "true" || t.val === "false") {
      this.adv();
      return t.val;
    }
    if (t.val === "none") {
      this.adv();
      return "null";
    }
    if (t.kind === "id") {
      this.adv();
      return t.val;
    }
    if (this.match("(")) {
      const e = this.parseExpr();
      this.expect(")");
      return `(${e})`;
    }
    if (this.match("[")) {
      const items: string[] = [];
      while (!this.match("]")) {
        items.push(this.parseExpr());
        this.match(",");
      }
      return `[${items.join(", ")}]`;
    }
    throw new Error(`ParseError:${t.line}:${t.col}: Unexpected token '${t.val || "EOF"}'`);
  }
}

function mapCType(ty: string): string {
  switch (ty) {
    case "i32": return "int32_t";
    case "i64": return "int64_t";
    case "f32": return "float";
    case "f64": return "double";
    case "bool": return "bool";
    case "str": return "const char*";
    case "void": return "void";
    default:
      if (ty.endsWith("[]")) return "void*";
      return ty.replace("?", "");
  }
}

function inferCType(expr: string): string {
  if (expr.startsWith('"') || expr.startsWith("(`") || expr.includes("String(")) return "const char*";
  if (expr.includes(".")) return "double";
  if (expr === "true" || expr === "false") return "bool";
  return "int32_t";
}

export function compileRot(src: string): { ok: true; js: string; c: string } | { ok: false; js: string; c: string; error: string } {
  try {
    const tokens = lex(src);
    const compiler = new Compiler(tokens, false);
    const { js, c } = compiler.parseProgram();
    return { ok: true, js, c };
  } catch (err) {
    return {
      ok: false,
      js: "",
      c: "",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function compileAndRunRot(src: string, stdinInput?: string | string[]): CompileResult {
  const start = performance.now();
  try {
    const stdinLines = Array.isArray(stdinInput)
      ? [...stdinInput]
      : stdinInput
        ? stdinInput.replace(/\r\n/g, "\n").split("\n")
        : [];
    const tokens = lex(src);
    const compiler = new Compiler(tokens, false);
    const { js, c } = compiler.parseProgram();
    const fn = new Function("__stdin", js);
    const output = String(fn(stdinLines) ?? "");
    return {
      ok: true,
      js,
      c,
      output,
      durationMs: Math.max(0, Math.round((performance.now() - start) * 100) / 100),
    };
  } catch (err) {
    return {
      ok: false,
      js: "",
      c: "",
      output: "",
      error: err instanceof Error ? err.message : String(err),
      durationMs: Math.max(0, Math.round((performance.now() - start) * 100) / 100),
    };
  }
}

export const ROT_CANCELLED = "__ROT_CANCELLED__";

export interface InteractiveIO {
  onOutput: (text: string) => void;
  onInput: (prompt: string) => Promise<string>;
  isCancelled: () => boolean;
}

export async function runRotInteractive(src: string, io: InteractiveIO): Promise<CompileResult> {
  const start = performance.now();
  let js = "";
  let c = "";
  const outLines: string[] = [];

  try {
    const tokens = lex(src);
    const syncCompiler = new Compiler(tokens, false);
    const syncOut = syncCompiler.parseProgram();
    js = syncOut.js;
    c = syncOut.c;

    const asyncCompiler = new Compiler(tokens, true, collectUserFns(tokens));
    const asyncOut = asyncCompiler.parseProgram();

    const __print = (text: string) => {
      if (io.isCancelled()) throw new Error(ROT_CANCELLED);
      const s = String(text);
      outLines.push(s);
      io.onOutput(s);
    };

    const __input = async (prompt = "") => {
      if (io.isCancelled()) throw new Error(ROT_CANCELLED);
      const p = String(prompt ?? "");
      const val = await io.onInput(p);
      if (io.isCancelled()) throw new Error(ROT_CANCELLED);
      outLines.push(p + val);
      return val;
    };

    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
      ...args: string[]
    ) => (
      printFn: (text: string) => void,
      inputFn: (prompt?: string) => Promise<string>,
    ) => Promise<unknown>;

    const runner = new AsyncFunction("__print", "__input", asyncOut.js);
    await Promise.resolve();
    if (io.isCancelled()) throw new Error(ROT_CANCELLED);
    await runner(__print, __input);

    return {
      ok: true,
      js,
      c,
      output: outLines.join("\n"),
      durationMs: Math.max(0, Math.round((performance.now() - start) * 100) / 100),
    };
  } catch (err) {
    return {
      ok: false,
      js,
      c,
      output: outLines.join("\n"),
      error: err instanceof Error ? err.message : String(err),
      durationMs: Math.max(0, Math.round((performance.now() - start) * 100) / 100),
    };
  }
}
