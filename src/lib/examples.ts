export interface RotExample {
  id: string;
  label: string;
  code: string;
}

export const ROT_EXAMPLES: RotExample[] = [
  {
    id: "hello",
    label: "Hello World",
    code: `// Rot v1.0.0 — Live In-Browser Compiler
fn greet(name: str, ver: f64) -> str {
    return "Hello, {name}! Running Rot v{ver}."
}

fn main() {
    let msg = greet("World", 1.0)
    print(msg)

    var sum = 0
    for i in 1..=5 {
        sum = sum + i * i
    }
    print("Sum of squares (1..=5) = {sum}")
    print("CPUs detected: {thread_cpu_count()}")
}
`,
  },
  {
    id: "battle",
    label: "Battle Sim",
    code: `// Classic Rot RPG Simulator
struct Hero {
    name: str
    hp: i32
    atk: i32
}

fn main() {
    var hero = Hero("Neotic", 56, 18)
    var bug = Hero("NullBug", 72, 9)
    var round = 1

    while hero.hp > 0 && bug.hp > 0 {
        bug.hp = bug.hp - hero.atk
        if bug.hp < 0 {
            bug.hp = 0
        }
        print("--- Round {round} ---")
        print("{hero.name} hits {bug.name} for {hero.atk} damage! ({bug.name} HP: {bug.hp})")
        if bug.hp == 0 {
            break
        }
        hero.hp = hero.hp - bug.atk
        print("{bug.name} strikes back for {bug.atk}! ({hero.name} HP: {hero.hp})")
        round = round + 1
    }

    if hero.hp > 0 {
        print("Winner: {hero.name} with {hero.hp} HP left!")
    } else {
        print("Winner: {bug.name} with {bug.hp} HP left!")
    }
}
`,
  },
  {
    id: "math3d",
    label: "3D Projection",
    code: `// 3D Wireframe Cube Math (from examples/cube3d.rot)
struct Vec3 { x: f64, y: f64, z: f64 }

fn project_x(v: Vec3, angle: f64) -> i32 {
    let rx = v.x * math_cos(angle) - v.z * math_sin(angle)
    let rz = v.x * math_sin(angle) + v.z * math_cos(angle) + 3.2
    return (240.0 + (rx / rz) * 260.0) as i32
}

fn project_y(v: Vec3, angle: f64) -> i32 {
    let rz = v.x * math_sin(angle) + v.z * math_cos(angle) + 3.2
    let tilt = angle * 0.6
    let ry = v.y * math_cos(tilt) - (rz - 3.2) * math_sin(tilt)
    return (180.0 + (ry / rz) * 260.0) as i32
}

fn main() {
    let corners: Vec3[] = [
        Vec3(-1.0, -1.0, -1.0),
        Vec3(1.0, -1.0, -1.0),
        Vec3(1.0, 1.0, 1.0),
        Vec3(-1.0, 1.0, 1.0)
    ]
    let angle = 0.7854
    for i in 0..len(corners) {
        let v = corners[i]
        print("Vertex {i}: screen=({project_x(v, angle)}, {project_y(v, angle)})")
    }
}
`,
  },
  {
    id: "fib",
    label: "Fibonacci",
    code: `// Recursive + iterative Fibonacci in Rot
fn fib(n: i32) -> i32 {
    if n <= 1 {
        return n
    }
    return fib(n - 1) + fib(n - 2)
}

fn main() {
    var seq: i32[] = []
    for i in 0..10 {
        push(seq, fib(i))
    }
    print("First 10 Fibonacci numbers:")
    var line = ""
    for n in seq {
        if len(line) > 0 {
            line = line + ", "
        }
        line = line + "{n}"
    }
    print(line)
}
`,
  },
  {
    id: "calculator",
    label: "Calculator",
    code: `// Rot v1.3.0 — Signature Flow Syntax Calculator
a = input("First: ") |> num
op = input("Op (+ - * / % ^ sqrt): ")

if op == "sqrt" => a |> sqrt |> print
else {
    b = input("Second: ") |> num
    if op == "+" => print(a + b)
    else if op == "-" => print(a - b)
    else if op == "*" => print(a * b)
    else if op == "/" => if b == 0.0 => print("Error: divide by zero") else => print(a / b)
    else if op == "%" => if b == 0.0 => print("Error: divide by zero") else => print(((a as i64) % (b as i64)) as f64)
    else if op == "^" => print(pow(a, b))
    else => print("Unknown operator")
}
`,
  },
];
