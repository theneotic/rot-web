export interface BuiltinEntry {
  name: string;
  signature: string;
  description: string;
  badge?: string;
}

export interface BuiltinGroup {
  id: string;
  title: string;
  summary: string;
  items: BuiltinEntry[];
}

export interface StdModuleEntry {
  path: string;
  title: string;
  description: string;
  importLine: string;
  functions: {
    name: string;
    signature: string;
    description: string;
  }[];
}

export const STDLIB_GROUPS: BuiltinGroup[] = [
  {
    id: "collections",
    title: "01 // Collections & Maps",
    summary: "Dynamic lists (T[]) and string-keyed hash maps (Map<str, V>).",
    items: [
      {
        name: "len",
        signature: "len(x: str | T[] | Map<str, V>) -> i32",
        description: "Returns the length of a string, list, or hash map.",
      },
      {
        name: "push",
        signature: "push(xs: T[], v: T) -> void",
        description: "Appends value v to the end of dynamic list xs.",
      },
      {
        name: "pop",
        signature: "pop(xs: T[]) -> T",
        description: "Removes and returns the last element from list xs.",
      },
      {
        name: "map_new",
        signature: "map_new() -> Map<str, V>",
        description: "Allocates a new empty string-keyed hash map.",
      },
      {
        name: "map_set",
        signature: "map_set(m: Map<str, V>, k: str, v: V) -> void",
        description: "Inserts or updates key k with value v in map m.",
      },
      {
        name: "map_get",
        signature: "map_get(m: Map<str, V>, k: str) -> V?",
        description: "Looks up key k in map m, returning none if absent.",
      },
      {
        name: "map_has",
        signature: "map_has(m: Map<str, V>, k: str) -> bool",
        description: "Returns true when key k is present in map m.",
      },
      {
        name: "map_remove",
        signature: "map_remove(m: Map<str, V>, k: str) -> bool",
        description: "Deletes key k from map m; returns true if removed.",
      },
      {
        name: "map_keys",
        signature: "map_keys(m: Map<str, V>) -> str[]",
        description: "Returns all keys stored in map m as a str[] list.",
      },
    ],
  },
  {
    id: "strings",
    title: "02 // Strings",
    summary: "Low-level character inspection, slicing, and prefix matching.",
    items: [
      {
        name: "str_char_at",
        signature: "str_char_at(s: str, i: i32) -> i32",
        description: "Returns the byte/character code at index i, or -1 if out of bounds.",
      },
      {
        name: "str_slice",
        signature: "str_slice(s: str, start: i32, end: i32) -> str",
        description: "Extracts substring from start (inclusive) to end (exclusive).",
      },
      {
        name: "str_from_char",
        signature: "str_from_char(code: i32) -> str",
        description: "Constructs a single-character string from an integer code.",
      },
      {
        name: "str_starts_with",
        signature: "str_starts_with(s: str, prefix: str) -> bool",
        description: "Checks whether string s begins with prefix.",
      },
    ],
  },
  {
    id: "conversions",
    title: "03 // Conversions",
    summary: "Explicit parsing and formatting between numeric types and str.",
    items: [
      {
        name: "str_to_i32",
        signature: "str_to_i32(s: str) -> i32",
        description: "Parses string s into a signed 32-bit integer.",
      },
      {
        name: "str_to_f64",
        signature: "str_to_f64(s: str) -> f64",
        description: "Parses string s into a 64-bit floating-point number.",
      },
      {
        name: "int_to_str",
        signature: "int_to_str(n: i32) -> str",
        description: "Converts a 32-bit integer to its decimal string representation.",
      },
      {
        name: "i64_to_str",
        signature: "i64_to_str(n: i64) -> str",
        description: "Converts a 64-bit integer to its decimal string representation.",
      },
      {
        name: "float_to_str",
        signature: "float_to_str(x: f64) -> str",
        description: "Converts a 64-bit float to a string.",
      },
    ],
  },
  {
    id: "buffer",
    title: "04 // Growable String Buffer",
    summary: "Handle-based mutable byte/string builder for fast concatenation.",
    items: [
      {
        name: "buf_new",
        signature: "buf_new() -> i32",
        description: "Creates a new growable string buffer and returns its handle ID.",
      },
      {
        name: "buf_push",
        signature: "buf_push(id: i32, s: str) -> void",
        description: "Appends string s onto buffer id.",
      },
      {
        name: "buf_push_char",
        signature: "buf_push_char(id: i32, code: i32) -> void",
        description: "Appends a single character code onto buffer id.",
      },
      {
        name: "buf_len",
        signature: "buf_len(id: i32) -> i32",
        description: "Returns the current length in bytes of buffer id.",
      },
      {
        name: "buf_clear",
        signature: "buf_clear(id: i32) -> void",
        description: "Resets buffer id length to zero for reuse.",
      },
      {
        name: "buf_to_str",
        signature: "buf_to_str(id: i32) -> str",
        description: "Copies the accumulated contents of buffer id into a str.",
      },
    ],
  },
  {
    id: "io_os",
    title: "05 // Console, CLI, Files & OS",
    summary: "Interactive stdin, CLI arguments, text/binary file I/O, environment, and exit.",
    items: [
      {
        name: "input",
        signature: "input(prompt: str) -> str",
        description: "Writes prompt and reads a line from stdin or the inline browser terminal.",
        badge: "v1.2",
      },
      {
        name: "eprint",
        signature: "eprint(msg: str) -> void",
        description: "Prints a diagnostic line to standard error.",
      },
      {
        name: "arg_count",
        signature: "arg_count() -> i32",
        description: "Returns the total number of command-line arguments.",
      },
      {
        name: "arg_get",
        signature: "arg_get(i: i32) -> str",
        description: "Returns argument at index i (0 is the executable/script path).",
      },
      {
        name: "read_file",
        signature: "read_file(path: str) -> str?",
        description: "Reads a UTF-8 file into an optional string (none on failure).",
      },
      {
        name: "write_file",
        signature: "write_file(path: str, content: str) -> bool",
        description: "Writes string content to path; returns true on success.",
      },
      {
        name: "read_bytes",
        signature: "read_bytes(path: str) -> i32[]?",
        description: "Reads raw bytes (0..255) from path, or none on failure.",
      },
      {
        name: "write_bytes",
        signature: "write_bytes(path: str, data: i32[]) -> bool",
        description: "Writes an i32[] byte buffer to binary file path.",
      },
      {
        name: "env_get",
        signature: "env_get(name: str) -> str?",
        description: "Reads environment variable name, returning none if unset.",
      },
      {
        name: "exit",
        signature: "exit(code: i32) -> void",
        description: "Immediately exits the program with status code.",
      },
    ],
  },
  {
    id: "raw",
    title: "06 // Raw Memory (raw { ... })",
    summary: "Explicit unmanaged heap access gated inside raw { ... } blocks.",
    items: [
      {
        name: "raw_alloc",
        signature: "raw_alloc(bytes: i32) -> i64",
        description: "Allocates bytes of unmanaged memory; must be inside raw { ... }.",
      },
      {
        name: "raw_free",
        signature: "raw_free(ptr: i64) -> void",
        description: "Frees a pointer previously returned by raw_alloc.",
      },
      {
        name: "raw_write_u8",
        signature: "raw_write_u8(ptr: i64, off: i32, v: i32) -> void",
        description: "Stores the low 8 bits of v at address ptr + off.",
      },
      {
        name: "raw_read_u8",
        signature: "raw_read_u8(ptr: i64, off: i32) -> i32",
        description: "Loads an unsigned 8-bit integer from ptr + off.",
      },
      {
        name: "raw_write_i32",
        signature: "raw_write_i32(ptr: i64, off: i32, v: i32) -> void",
        description: "Stores a 32-bit integer at byte offset ptr + off.",
      },
      {
        name: "raw_read_i32",
        signature: "raw_read_i32(ptr: i64, off: i32) -> i32",
        description: "Loads a 32-bit integer from byte offset ptr + off.",
      },
    ],
  },
  {
    id: "gfx",
    title: "07 // 2D Graphics (P3 PPM)",
    summary: "Software RGB pixel framebuffers with line/rect drawing and PPM export.",
    items: [
      {
        name: "gfx_new",
        signature: "gfx_new(w: i32, h: i32) -> i32",
        description: "Creates an RGB canvas of size w x h and returns its handle ID.",
      },
      {
        name: "gfx_clear",
        signature: "gfx_clear(id: i32, r: i32, g: i32, b: i32) -> void",
        description: "Fills the entire canvas with color (r, g, b).",
      },
      {
        name: "gfx_set_pixel",
        signature: "gfx_set_pixel(id: i32, x: i32, y: i32, r: i32, g: i32, b: i32) -> void",
        description: "Plots a single RGB pixel at (x, y) on canvas id.",
      },
      {
        name: "gfx_fill_rect",
        signature: "gfx_fill_rect(id: i32, x: i32, y: i32, w: i32, h: i32, r: i32, g: i32, b: i32) -> void",
        description: "Draws a solid filled rectangle on canvas id.",
      },
      {
        name: "gfx_draw_line",
        signature: "gfx_draw_line(id: i32, x0: i32, y0: i32, x1: i32, y1: i32, r: i32, g: i32, b: i32) -> void",
        description: "Rasterizes a line from (x0, y0) to (x1, y1) on canvas id.",
      },
      {
        name: "gfx_save_ppm",
        signature: "gfx_save_ppm(id: i32, path: str) -> bool",
        description: "Writes canvas id out as a P3 ASCII PPM image file.",
      },
    ],
  },
  {
    id: "windowing",
    title: "08 // Real-Time Windowing & Input",
    summary: "Native Win32 desktop windows, framebuffer blitting, and keyboard polling.",
    items: [
      {
        name: "win_open",
        signature: "win_open(title: str, w: i32, h: i32) -> i32",
        description: "Opens a native desktop window of size w x h and returns its handle.",
      },
      {
        name: "win_poll",
        signature: "win_poll(id: i32) -> bool",
        description: "Pumps OS window messages; returns false if the user closed the window.",
      },
      {
        name: "win_present",
        signature: "win_present(win_id: i32, gfx_id: i32) -> bool",
        description: "Blits framebuffer gfx_id into window win_id.",
      },
      {
        name: "win_close",
        signature: "win_close(id: i32) -> void",
        description: "Closes window id and releases native window handles.",
      },
      {
        name: "win_key_down",
        signature: "win_key_down(key: i32) -> bool",
        description: "Returns true while virtual key code key is held down (browser stub returns false).",
        badge: "v1.4",
      },
    ],
  },
  {
    id: "net",
    title: "09 // Networking (TCP Client & Server)",
    summary: "Cross-platform TCP sockets (Winsock2 on Windows, POSIX on Unix) & HTTP/1.1.",
    items: [
      {
        name: "net_http_get",
        signature: "net_http_get(host: str, port: i32, path: str) -> str?",
        description: "Executes an HTTP/1.1 GET request over TCP and returns the response.",
      },
      {
        name: "net_listen",
        signature: "net_listen(host: str, port: i32) -> i32",
        description: "Binds a TCP server socket on host:port and returns its listener ID.",
      },
      {
        name: "net_accept",
        signature: "net_accept(server_id: i32) -> i32",
        description: "Blocks for an incoming TCP client and returns its connection ID.",
      },
      {
        name: "net_read",
        signature: "net_read(conn_id: i32) -> str?",
        description: "Reads request bytes from connection conn_id as an optional string.",
      },
      {
        name: "net_write",
        signature: "net_write(conn_id: i32, data: str) -> bool",
        description: "Writes string payload data to TCP connection conn_id.",
      },
      {
        name: "net_close",
        signature: "net_close(id: i32) -> void",
        description: "Closes a TCP listener or client connection handle.",
      },
    ],
  },
  {
    id: "math_sys",
    title: "10 // Math, Random, Timing & Threading",
    summary: "Floating-point math, PRNG integers, millisecond clocks, sleep, and threads.",
    items: [
      {
        name: "math_sqrt",
        signature: "math_sqrt(x: f64) -> f64",
        description: "Returns the square root of x.",
      },
      {
        name: "math_sin",
        signature: "math_sin(x: f64) -> f64",
        description: "Returns the sine of angle x (in radians).",
      },
      {
        name: "math_cos",
        signature: "math_cos(x: f64) -> f64",
        description: "Returns the cosine of angle x (in radians).",
      },
      {
        name: "math_abs",
        signature: "math_abs(x: f64) -> f64",
        description: "Returns the absolute value of x.",
      },
      {
        name: "math_floor",
        signature: "math_floor(x: f64) -> f64",
        description: "Rounds x down to the nearest whole number.",
      },
      {
        name: "math_pow",
        signature: "math_pow(a: f64, b: f64) -> f64",
        description: "Raises base a to exponent b.",
      },
      {
        name: "math_min",
        signature: "math_min(a: f64, b: f64) -> f64",
        description: "Returns the smaller of a and b.",
      },
      {
        name: "math_max",
        signature: "math_max(a: f64, b: f64) -> f64",
        description: "Returns the larger of a and b.",
      },
      {
        name: "rand_int",
        signature: "rand_int(lo: i32, hi: i32) -> i32",
        description: "Generates a pseudo-random integer in the inclusive range [lo, hi].",
        badge: "v1.4",
      },
      {
        name: "time_ms",
        signature: "time_ms() -> i64",
        description: "Returns current Unix epoch time in milliseconds.",
      },
      {
        name: "sleep_ms",
        signature: "sleep_ms(ms: i32) -> void",
        description: "Pauses the current thread for ms milliseconds.",
      },
      {
        name: "thread_id",
        signature: "thread_id() -> i32",
        description: "Returns the current OS thread identifier.",
      },
      {
        name: "thread_cpu_count",
        signature: "thread_cpu_count() -> i32",
        description: "Detects available logical CPU cores.",
      },
    ],
  },
  {
    id: "flow_aliases",
    title: "11 // Flow Syntax Aliases",
    summary: "Short ergonomic aliases designed for left-associative |> pipelines (v1.3+).",
    items: [
      {
        name: "num",
        signature: "num(s: str) -> f64",
        description: "Short alias for str_to_f64 — ideal with input(...) |> num.",
        badge: "alias",
      },
      {
        name: "int",
        signature: "int(s: str) -> i32",
        description: "Short alias for str_to_i32 — parses string input into i32.",
        badge: "alias",
      },
      {
        name: "sqrt",
        signature: "sqrt(x: f64) -> f64",
        description: "Short alias for math_sqrt — works cleanly in x |> sqrt |> print.",
        badge: "alias",
      },
      {
        name: "abs",
        signature: "abs(x: f64) -> f64",
        description: "Short alias for math_abs.",
        badge: "alias",
      },
      {
        name: "floor",
        signature: "floor(x: f64) -> f64",
        description: "Short alias for math_floor.",
        badge: "alias",
      },
      {
        name: "sin",
        signature: "sin(x: f64) -> f64",
        description: "Short alias for math_sin.",
        badge: "alias",
      },
      {
        name: "cos",
        signature: "cos(x: f64) -> f64",
        description: "Short alias for math_cos.",
        badge: "alias",
      },
      {
        name: "pow",
        signature: "pow(a: f64, b: f64) -> f64",
        description: "Short alias for math_pow.",
        badge: "alias",
      },
      {
        name: "min",
        signature: "min(a: f64, b: f64) -> f64",
        description: "Short alias for math_min.",
        badge: "alias",
      },
      {
        name: "max",
        signature: "max(a: f64, b: f64) -> f64",
        description: "Short alias for math_max.",
        badge: "alias",
      },
    ],
  },
];

export const STD_MODULES: StdModuleEntry[] = [
  {
    path: "std/math.rot",
    title: "Math Utilities",
    description: "Mathematical constants, clamping, linear interpolation, rounding, angle conversion, and 2D distance.",
    importLine: 'import "std/math.rot"',
    functions: [
      { name: "pi", signature: "pi() -> f64", description: "Returns pi (3.141592653589793)." },
      { name: "tau", signature: "tau() -> f64", description: "Returns tau = 2*pi (6.283185307179586)." },
      { name: "e", signature: "e() -> f64", description: "Returns Euler's number e (2.718281828459045)." },
      { name: "clamp", signature: "clamp(x: f64, lo: f64, hi: f64) -> f64", description: "Clamps x to [lo, hi]." },
      { name: "lerp", signature: "lerp(a: f64, b: f64, t: f64) -> f64", description: "Linearly interpolates between a and b by t." },
      { name: "round_num", signature: "round_num(x: f64) -> f64", description: "Rounds x to the nearest whole number." },
      { name: "deg_to_rad", signature: "deg_to_rad(deg: f64) -> f64", description: "Converts degrees to radians." },
      { name: "rad_to_deg", signature: "rad_to_deg(rad: f64) -> f64", description: "Converts radians to degrees." },
      { name: "dist2d", signature: "dist2d(x1: f64, y1: f64, x2: f64, y2: f64) -> f64", description: "Euclidean distance between (x1, y1) and (x2, y2)." },
    ],
  },
  {
    path: "std/strings.rot",
    title: "String Helpers",
    description: "Substring search, repetition, suffix matching, array joining, and whitespace trimming.",
    importLine: 'import "std/strings.rot"',
    functions: [
      { name: "str_contains", signature: "str_contains(haystack: str, needle: str) -> bool", description: "Returns true if needle occurs inside haystack." },
      { name: "str_repeat", signature: "str_repeat(s: str, count: i32) -> str", description: "Repeats string s count times using buf_new()." },
      { name: "str_ends_with", signature: "str_ends_with(s: str, suffix: str) -> bool", description: "Checks whether s ends with suffix." },
      { name: "str_join", signature: "str_join(items: str[], sep: str) -> str", description: "Joins string items with separator sep." },
      { name: "str_trim_spaces", signature: "str_trim_spaces(s: str) -> str", description: "Strips leading and trailing ASCII whitespace." },
    ],
  },
  {
    path: "std/json.rot",
    title: "JSON Serialization",
    description: "Allocation-conscious pure-Rot JSON escaping, primitive encoding, and object builders.",
    importLine: 'import "std/json.rot"',
    functions: [
      { name: "json_escape", signature: "json_escape(s: str) -> str", description: "Escapes quotes, backslashes, and control characters." },
      { name: "json_str", signature: "json_str(s: str) -> str", description: "Wraps escaped string s in JSON double quotes." },
      { name: "json_num", signature: "json_num(x: f64) -> str", description: "Formats float x as a JSON number." },
      { name: "json_int", signature: "json_int(n: i32) -> str", description: "Formats integer n as a JSON number." },
      { name: "json_bool", signature: "json_bool(b: bool) -> str", description: "Returns \"true\" or \"false\"." },
      { name: "json_kv", signature: "json_kv(key: str, val_json: str) -> str", description: "Builds a \"key\":val_json property pair." },
      { name: "json_obj", signature: "json_obj(fields: str[]) -> str", description: "Joins property pairs into a JSON object { ... }." },
    ],
  },
  {
    path: "std/http.rot",
    title: "HTTP/1.1 Helpers",
    description: "HTTP/1.1 response builders and request-line method/path matching for net_* servers.",
    importLine: 'import "std/http.rot"',
    functions: [
      { name: "http_response", signature: "http_response(status: str, content_type: str, body: str) -> str", description: "Formats a complete HTTP/1.1 response with Content-Length." },
      { name: "http_ok", signature: "http_ok(body: str) -> str", description: "Returns 200 OK text/plain response." },
      { name: "http_html", signature: "http_html(body: str) -> str", description: "Returns 200 OK text/html; charset=utf-8 response." },
      { name: "http_json", signature: "http_json(json_body: str) -> str", description: "Returns 200 OK application/json response." },
      { name: "http_not_found", signature: "http_not_found(msg: str) -> str", description: "Returns 404 Not Found text/plain response." },
      { name: "http_method_is", signature: "http_method_is(req: str, method: str) -> bool", description: "Checks whether request starts with METHOD + space." },
      { name: "http_path_is", signature: "http_path_is(req: str, path: str) -> bool", description: "Parses request target and checks exact path match." },
    ],
  },
];
