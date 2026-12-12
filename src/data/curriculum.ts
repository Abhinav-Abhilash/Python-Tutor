import type { CurriculumDay, CurriculumTopic } from "@/types/studio";

export const YOUTUBE_COURSE_VIDEO_ID = "ix9cRaBkVe0";
export const YOUTUBE_COURSE_TITLE = "Bro Code — Python Full Course (12 Hours)";

export const CURRICULUM_DAYS: CurriculumDay[] = [
  {
    day: 1,
    phase: 1,
    title: "Day 1: Foundations, Variables, Input & Arithmetic",
    timeRangeLabel: "00:00:00 – 00:46:30",
    topics: [
      {
        id: "d1-variables-casting",
        day: 1,
        title: "Variables, Data Types & Type Casting",
        subtitle: "Strings, ints, floats, booleans, and explicit type conversions",
        startSec: 0,
        endSec: 1335,
        startLabel: "00:00:00",
        endLabel: "00:22:15",
        runMode: "pyodide",
        practicePythonIds: [],
        thirtyDaysChapters: [1, 2],
        defaultStdin: "",
        starterCode: `# Day 1.1 — Variables & Type Casting
coder_name = "Ada"
age = 24
gpa = 3.92
is_active = True

print(f"Coder: {coder_name} ({type(coder_name).__name__})")
print(f"Next year age: {int(age) + 1}")
print(f"GPA as int: {int(gpa)} | Boolean as int: {int(is_active)}")`,
        visualizerPreset: {
          id: "vis-rebinding",
          title: "Variable Rebinding & Type Changes",
          description:
            "Watch Python rebind variable labels to new objects in memory as types change.",
          code: `score = 10
backup = score
score = score + 5
score = "fifteen"
pi = 3.14
ratio = int(pi)
print(backup, score, ratio)`,
        },
        miniProject: {
          title: "Profile Telemetry Card",
          summary:
            "Declare typed profile variables, cast numeric metrics cleanly, and print an aligned status readout.",
          requirements: [
            "Define at least one str, int, float, and bool variable.",
            "Demonstrate explicit int(), float(), and str() conversions.",
            "Print formatted f-string lines showing both value and type(x).__name__.",
          ],
          stretchGoal:
            "Compute a percentage completion score rounded to 2 decimal places.",
          starterCode: `# Mini-Project: Profile Telemetry Card
handle = "pylearn_dev"
streak_days = "14"
hours_logged = 18.75
pro_mode = True

days_num = int(streak_days)
avg_hours = hours_logged / days_num
print(f"User: {handle} | Streak: {days_num}d | Avg/day: {avg_hours:.2f}h | Pro: {pro_mode}")`,
        },
      },
      {
        id: "d1-input-math",
        day: 1,
        title: "User Input, f-Strings & Arithmetic",
        subtitle: "Interactive input(), math module, and expression evaluation",
        startSec: 1335,
        endSec: 2790,
        startLabel: "00:22:15",
        endLabel: "00:46:30",
        runMode: "pyodide",
        practicePythonIds: [1, 38],
        thirtyDaysChapters: [2, 3],
        defaultStdin: "Maya\n22\n",
        starterCode: `import math

name = input("Enter your name: ")
age = int(input("Enter your age: "))
year_100 = 2026 + (100 - age)

print(f"Hello {name}! You will turn 100 in {year_100}.")
print(f"Circle area (r=5): {math.pi * math.pow(5, 2):.2f}")`,
        visualizerPreset: {
          id: "vis-arithmetic",
          title: "Step-by-Step Arithmetic & Reassignment",
          description:
            "Trace how expressions evaluate and update accumulator variables.",
          code: `price = 19.99
qty = 3
subtotal = price * qty
tax = round(subtotal * 0.08, 2)
total = round(subtotal + tax, 2)
print("Total:", total)`,
        },
        miniProject: {
          title: "Interactive Checkout Calculator",
          summary:
            "Read an item name, unit price, and quantity via input() and print an itemized receipt.",
          requirements: [
            "Read 3 inputs using input() and cast price (float) and quantity (int).",
            "Calculate subtotal, 7.5% tax, and final total.",
            "Output a clean receipt using f-strings.",
          ],
          stretchGoal:
            "Use math.hypot(a, b) in a second section to calculate triangle hypotenuse.",
          starterCode: `# Enter 3 lines in Stdin: item, price, quantity
item = input("Item: ")
price = float(input("Price: "))
qty = int(input("Qty: "))

subtotal = price * qty
tax = subtotal * 0.075
print(f"{qty}x {item} -> Subtotal: \${subtotal:.2f}, Tax: \${tax:.2f}, Total: \${subtotal + tax:.2f}")`,
        },
      },
    ],
  },
  {
    day: 2,
    phase: 1,
    title: "Day 2: Control Flow, Logical Ops & String Slicing",
    timeRangeLabel: "00:46:30 – 01:32:45",
    topics: [
      {
        id: "d2-conditionals",
        day: 2,
        title: "If / Elif / Else & Logical Operators",
        subtitle: "Branching, and/or/not, and ternary conditional expressions",
        startSec: 2790,
        endSec: 4200,
        startLabel: "00:46:30",
        endLabel: "01:10:00",
        runMode: "pyodide",
        practicePythonIds: [2],
        thirtyDaysChapters: [9],
        defaultStdin: "42\n",
        starterCode: `num = int(input("Pick an integer: "))

if num % 4 == 0:
    print(f"{num} is a multiple of 4!")
elif num % 2 == 0:
    print(f"{num} is even.")
else:
    print(f"{num} is odd.")

status = "POSITIVE" if num > 0 else "ZERO OR NEGATIVE"
print("Sign:", status)`,
        visualizerPreset: {
          id: "vis-branching",
          title: "Conditional Branch Trace",
          description:
            "Step through if/elif/else gates and inspect which branch executes.",
          code: `temp = 27
is_sunny = True

if temp >= 30 and is_sunny:
    advisory = "Heat Alert"
elif 20 <= temp < 30 and is_sunny:
    advisory = "Ideal Weather"
else:
    advisory = "Carry Jacket"

print(advisory)`,
        },
        miniProject: {
          title: "Smart Weight & Unit Converter",
          summary:
            "Convert user-entered weights between Kilograms and Pounds with input validation.",
          requirements: [
            "Read a numeric weight and unit ('K' or 'L') via input().",
            "Handle invalid unit codes gracefully with an else branch.",
            "Print the converted weight rounded to 2 decimals.",
          ],
          stretchGoal:
            "Add a ternary warning if the entered weight is <= 0.",
          starterCode: `# Stdin example:
# 72.5
# K
weight = float(input("Weight: "))
unit = input("Kilograms or Pounds? (K/L): ").strip().upper()

if unit == "K":
    print(f"{weight * 2.20462:.2f} lbs")
elif unit == "L":
    print(f"{weight / 2.20462:.2f} kg")
else:
    print(f"Unsupported unit: {unit}")`,
        },
      },
      {
        id: "d2-strings-slicing",
        day: 2,
        title: "String Methods, Indexing & Slicing",
        subtitle: "[start:end:step], palindrome checks, and string normalization",
        startSec: 4200,
        endSec: 5565,
        startLabel: "01:10:00",
        endLabel: "01:32:45",
        runMode: "pyodide",
        practicePythonIds: [6],
        thirtyDaysChapters: [4],
        defaultStdin: "Racecar\n",
        starterCode: `word = input("Enter a word: ").strip()
normalized = word.lower()
reversed_word = normalized[::-1]

print(f"Original: {word} | Length: {len(word)}")
print(f"First 3: {word[:3]} | Every 2nd: {word[::2]}")
print(f"Palindrome? {normalized == reversed_word}")`,
        visualizerPreset: {
          id: "vis-slicing",
          title: "String & List Slicing Mechanics",
          description:
            "Visualize positive/negative slice bounds and stride [::-1] reversal.",
          code: `code = "PYLEARN-2026"
prefix = code[:7]
year = code[-4:]
every_other = code[::2]
flipped = prefix[::-1]
print(prefix, year, every_other, flipped)`,
        },
        miniProject: {
          title: "Email Slicer & Palindrome Checker",
          summary:
            "Split an email address into username and domain using index slicing and verify username symmetry.",
          requirements: [
            "Find '@' using .index('@') or .find('@').",
            "Extract username = email[:idx] and domain = email[idx+1:].",
            "Check if username equals username[::-1] ignoring case.",
          ],
          stretchGoal:
            "Mask the middle characters of the username with asterisks.",
          starterCode: `email = "anna@pylearn.dev"
at_idx = email.find("@")
username = email[:at_idx]
domain = email[at_idx + 1:]
print(f"User: {username} | Domain: {domain} | Palindrome: {username == username[::-1]}")`,
        },
      },
    ],
  },
  {
    day: 3,
    phase: 1,
    title: "Day 3: Format Specifiers, While/For & Nested Loops",
    timeRangeLabel: "01:32:45 – 02:20:10",
    topics: [
      {
        id: "d3-while-loops",
        day: 3,
        title: "Format Specifiers & While Loops",
        subtitle: "Alignment flags, loop invariants, break/continue, and divisors",
        startSec: 5565,
        endSec: 6920,
        startLabel: "01:32:45",
        endLabel: "01:55:20",
        runMode: "pyodide",
        practicePythonIds: [4, 8],
        thirtyDaysChapters: [10],
        defaultStdin: "1000\n5\n3\n",
        starterCode: `principal = float(input("Principal: "))
rate = float(input("Annual rate (%): "))
years = int(input("Years: "))

year = 1
balance = principal
while year <= years:
    balance *= (1 + rate / 100)
    print(f"Year {year:02d}: \${balance:>10,.2f}")
    year += 1`,
        visualizerPreset: {
          id: "vis-while-loop",
          title: "While Loop State & Accumulator",
          description:
            "Observe counter updates and loop exit conditions step by step.",
          code: `n = 12
d = 1
divisors = []
while d <= n:
    if n % d == 0:
        divisors.append(d)
    d += 1
print(divisors)`,
        },
        miniProject: {
          title: "Compound Interest Ledger",
          summary:
            "Simulate annual compounding using a while loop and right-aligned currency format specifiers.",
          requirements: [
            "Read principal, interest rate, and duration.",
            "Validate positive values with a loop guard.",
            "Print a formatted yearly table using :>10,.2f.",
          ],
          stretchGoal:
            "Report the exact year when the balance doubles.",
          starterCode: `balance = 500.0
rate = 0.08
year = 0
while year < 5:
    year += 1
    balance *= (1 + rate)
    print(f"Y{year}: \${balance:>8,.2f}")`,
        },
      },
      {
        id: "d3-for-nested-loops",
        day: 3,
        title: "For Loops, Ranges & Nested Loops",
        subtitle: "range(start, stop, step), iteration, and 2D coordinate grids",
        startSec: 6920,
        endSec: 8410,
        startLabel: "01:55:20",
        endLabel: "02:20:10",
        runMode: "pyodide",
        practicePythonIds: [3],
        thirtyDaysChapters: [10],
        defaultStdin: "3\n4\n",
        starterCode: `rows = int(input("Rows: "))
cols = int(input("Cols: "))

for r in range(1, rows + 1):
    line = ""
    for c in range(1, cols + 1):
        line += f"{r * c:>3} "
    print(line)`,
        visualizerPreset: {
          id: "vis-nested-loops",
          title: "Nested Loops & Matrix Construction",
          description:
            "Step through outer/inner loop counters building a 2D multiplication grid.",
          code: `matrix = []
for r in range(1, 4):
    row = []
    for c in range(1, 4):
        row.append(r * c)
    matrix.append(row)
print(matrix)`,
        },
        miniProject: {
          title: "Multiplication Matrix & Filter",
          summary:
            "Generate a multiplication grid with nested loops and filter values below a threshold.",
          requirements: [
            "Use nested for loops with range().",
            "Align columns evenly using format specifiers.",
            "Collect values < 10 into a separate summary list.",
          ],
          stretchGoal:
            "Print a mirrored triangle pattern using nested loops.",
          starterCode: `nums = [1, 1, 2, 3, 5, 8, 13, 21]
under_ten = [n for n in nums if n < 10]
print("Under 10:", under_ten)`,
        },
      },
    ],
  },
  {
    day: 4,
    phase: 1,
    title: "Day 4: Lists, Sets, Tuples & 2D Collections",
    timeRangeLabel: "02:20:10 – 03:08:30",
    topics: [
      {
        id: "d4-collections-aliasing",
        day: 4,
        title: "Lists, Sets & Tuples (Memory Aliasing)",
        subtitle: "Mutability, set intersections, and shared heap references",
        startSec: 8410,
        endSec: 9900,
        startLabel: "02:20:10",
        endLabel: "02:45:00",
        runMode: "pyodide",
        practicePythonIds: [5, 12],
        thirtyDaysChapters: [5, 6, 7],
        defaultStdin: "",
        starterCode: `a = [1, 1, 2, 3, 5, 8, 13]
b = [1, 2, 3, 4, 5, 6, 7, 8]

overlap = sorted(set(a) & set(b))
ends = [a[0], a[-1]]

print("Common elements:", overlap)
print("List ends:", ends)`,
        visualizerPreset: {
          id: "vis-list-aliasing",
          title: "List Aliasing vs Shallow Copy",
          description:
            "See two variables point to the exact same heap list object versus a distinct .copy() list.",
          code: `original = [10, 20, 30]
alias = original
clone = original.copy()

alias.append(40)
clone[0] = 999

print("original:", original)
print("alias:", alias)
print("clone:", clone)`,
        },
        miniProject: {
          title: "Shopping Cart Ledger",
          summary:
            "Manage dynamic item prices in parallel lists or tuples and deduplicate categories via sets.",
          requirements: [
            "Store items in a list and unique categories in a set.",
            "Support adding and removing items cleanly.",
            "Compute total cost and unique category count.",
          ],
          stretchGoal:
            "Demonstrate why cart_backup = cart mutates both unless .copy() is used.",
          starterCode: `cart = [("Keyboard", 79.5), ("Mouse", 39.0), ("USB-C Hub", 24.5)]
total = sum(price for _, price in cart)
print(f"Items: {len(cart)} | Total: \${total:.2f}")`,
        },
      },
      {
        id: "d4-2d-collections",
        day: 4,
        title: "2D Collections & Interactive Quiz Game",
        subtitle: "Nested lists/tuples, indexing [row][col], and scoring loops",
        startSec: 9900,
        endSec: 11310,
        startLabel: "02:45:00",
        endLabel: "03:08:30",
        runMode: "pyodide",
        practicePythonIds: [],
        thirtyDaysChapters: [5, 6],
        defaultStdin: "B\nA\nC\n",
        starterCode: `questions = (
    "Which data type is immutable?",
    "Which keyword exits a loop early?",
    "What does set([1, 1, 2]) return length of?",
)
options = (
    ("A. list", "B. tuple", "C. dict"),
    ("A. break", "B. pass", "C. next"),
    ("A. 3", "B. 1", "C. 2"),
)
answers = ("B", "A", "C")
score = 0

for i, q in enumerate(questions):
    print(f"\\nQ{i + 1}: {q}")
    for opt in options[i]:
        print(" ", opt)
    guess = input("Answer (A/B/C): ").strip().upper()
    if guess == answers[i]:
        score += 1
print(f"\\nFinal Score: {score}/{len(questions)}")`,
        visualizerPreset: {
          id: "vis-2d-grid",
          title: "2D Keypad Reference Structure",
          description:
            "Inspect how a 2D list holds references to inner row lists on the heap.",
          code: `num_pad = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
]
center = num_pad[1][1]
num_pad[0][2] = 99
print("Center:", center, "Row 0:", num_pad[0])`,
        },
        miniProject: {
          title: "CLI Quiz Arena",
          summary:
            "Build a multi-question quiz engine powered by 2D tuples and an answer key.",
          requirements: [
            "Store questions, 2D options, and correct answers.",
            "Compare user guesses case-insensitively.",
            "Display percentage score at the end.",
          ],
          stretchGoal:
            "Track incorrect questions and print a review summary.",
          starterCode: `keypad = ((1, 2, 3), (4, 5, 6), (7, 8, 9), ("*", 0, "#"))
for row in keypad:
    print(" ".join(str(cell) for cell in row))`,
        },
      },
    ],
  },
  {
    day: 5,
    phase: 1,
    title: "Day 5: Dictionaries & Random Guessing Games",
    timeRangeLabel: "03:08:30 – 03:52:12",
    topics: [
      {
        id: "d5-dictionaries",
        day: 5,
        title: "Dictionaries & Key-Value Mutation",
        subtitle: ".get(), .items(), nested dicts, and deduplication patterns",
        startSec: 11310,
        endSec: 12640,
        startLabel: "03:08:30",
        endLabel: "03:30:40",
        runMode: "pyodide",
        practicePythonIds: [14],
        thirtyDaysChapters: [8],
        defaultStdin: "popcorn\nsoda\nq\n",
        starterCode: `menu = {
    "pizza": 4.50,
    "nachos": 5.25,
    "popcorn": 6.00,
    "soda": 2.75,
}
cart = []
total = 0.0

while True:
    choice = input("Select item (q to quit): ").strip().lower()
    if choice == "q":
        break
    if choice in menu:
        cart.append(choice)
        total += menu[choice]
    else:
        print("Not on menu:", choice)

print(f"Order: {cart} | Total: \${total:.2f}")`,
        visualizerPreset: {
          id: "vis-dict-mutation",
          title: "Dictionary Mutation & Shared Reference",
          description:
            "Trace in-place key assignment, nested dict sharing, and .update() in the heap.",
          code: `inventory = {"apples": 4, "bananas": 2}
shared_ref = inventory
inventory["apples"] = 10
inventory["oranges"] = 7
snapshot = dict(inventory)
shared_ref.pop("bananas")
print("inventory:", inventory)
print("snapshot:", snapshot)`,
        },
        miniProject: {
          title: "Concession Stand POS",
          summary:
            "Build an interactive point-of-sale terminal backed by a price dictionary.",
          requirements: [
            "Display menu items formatted from menu.items().",
            "Loop until 'q' is entered, validating keys via menu.get().",
            "Print itemized totals and deduplicated unique items ordered.",
          ],
          stretchGoal:
            "Track quantity per item using a second dictionary counts[item] = counts.get(item, 0) + 1.",
          starterCode: `raw = ["a", "b", "a", "c", "b", "d"]
deduped = list(dict.fromkeys(raw))
print("Order-preserving dedupe:", deduped)`,
        },
      },
      {
        id: "d5-random-games",
        day: 5,
        title: "Random Numbers & Guessing Game",
        subtitle: "random.randint(), random.choice(), and game loops",
        startSec: 12640,
        endSec: 13932,
        startLabel: "03:30:40",
        endLabel: "03:52:12",
        runMode: "pyodide",
        practicePythonIds: [9],
        thirtyDaysChapters: [8, 10],
        defaultStdin: "5\n7\nexit\n",
        starterCode: `import random

random.seed(42)
secret = random.randint(1, 9)
guesses = 0

while True:
    raw = input("Guess 1-9 (or 'exit'): ").strip().lower()
    if raw == "exit":
        print("Exited game.")
        break
    guess = int(raw)
    guesses += 1
    if guess < secret:
        print("Too low!")
    elif guess > secret:
        print("Too high!")
    else:
        print(f"Exact match ({secret}) in {guesses} guesses!")
        break`,
        visualizerPreset: {
          id: "vis-dict-frequency",
          title: "Frequency Counter with Loops & Dict",
          description:
            "Trace building a histogram dictionary over a sequence of rolls.",
          code: `rolls = [2, 6, 2, 3, 6, 2]
freq = {}
for r in rolls:
    freq[r] = freq.get(r, 0) + 1
print(freq)`,
        },
        miniProject: {
          title: "Number Guessing & RPS Arena",
          summary:
            "Create a deterministic or random guessing game that tracks attempts and lets the user exit early.",
          requirements: [
            "Generate target integer in [1, 9] with random.randint(1, 9).",
            "Provide 'too low' / 'too high' / 'exact' feedback.",
            "Support typing 'exit' to quit and display attempt count.",
          ],
          stretchGoal:
            "Record best score across multiple rounds.",
          starterCode: `import random
choices = ("rock", "paper", "scissors")
print("CPU pick:", random.choice(choices))`,
        },
      },
    ],
  },
  // Phase 2-4 Scaffolded Placeholders (Days 6-20, 03:52:12 to 12:00:00)
  ...[
    { day: 6, phase: 2 as const, title: "Day 6: Functions, Arguments & Scope", startSec: 13932, endSec: 16200, startLabel: "03:52:12", endLabel: "04:30:00", chapters: [11], pp: [11, 13], runMode: "pyodide" as const },
    { day: 7, phase: 2 as const, title: "Day 7: *args, **kwargs & Iterables", startSec: 16200, endSec: 18000, startLabel: "04:30:00", endLabel: "05:00:00", chapters: [11, 12], pp: [7, 10], runMode: "pyodide" as const },
    { day: 8, phase: 2 as const, title: "Day 8: Membership, List Comprehensions & Match-Case", startSec: 18000, endSec: 19800, startLabel: "05:00:00", endLabel: "05:30:00", chapters: [13], pp: [7, 15], runMode: "pyodide" as const },
    { day: 9, phase: 2 as const, title: "Day 9: Modules, Scope Resolution & __main__", startSec: 19800, endSec: 21600, startLabel: "05:30:00", endLabel: "06:00:00", chapters: [12, 14], pp: [16], runMode: "pyodide" as const },
    { day: 10, phase: 2 as const, title: "Day 10: Banking App, Slot Machine & Encryption", startSec: 21600, endSec: 23700, startLabel: "06:00:00", endLabel: "06:35:00", chapters: [14, 15], pp: [18], runMode: "pyodide" as const },
    { day: 11, phase: 3 as const, title: "Day 11: Object-Oriented Programming & Class Variables", startSec: 23700, endSec: 25800, startLabel: "06:35:00", endLabel: "07:10:00", chapters: [21], pp: [], runMode: "pyodide" as const },
    { day: 12, phase: 3 as const, title: "Day 12: Inheritance, Multiple Inheritance & super()", startSec: 25800, endSec: 27900, startLabel: "07:10:00", endLabel: "07:45:00", chapters: [21], pp: [], runMode: "pyodide" as const },
    { day: 13, phase: 3 as const, title: "Day 13: Polymorphism, Duck Typing & Magic Methods", startSec: 27900, endSec: 29700, startLabel: "07:45:00", endLabel: "08:15:00", chapters: [21], pp: [], runMode: "pyodide" as const },
    { day: 14, phase: 3 as const, title: "Day 14: @property, Decorators & Exception Handling", startSec: 29700, endSec: 31800, startLabel: "08:15:00", endLabel: "08:50:00", chapters: [14, 17], pp: [], runMode: "pyodide" as const },
    { day: 15, phase: 3 as const, title: "Day 15: File Detection, Reading & Writing JSON/CSV", startSec: 31800, endSec: 33900, startLabel: "08:50:00", endLabel: "09:25:00", chapters: [19], pp: [22, 23], runMode: "pyodide" as const },
    { day: 16, phase: 4 as const, title: "Day 16: Dates, Times, Alarm Clock & Multithreading", startSec: 33900, endSec: 36000, startLabel: "09:25:00", endLabel: "10:00:00", chapters: [16], pp: [], runMode: "pyodide" as const },
    { day: 17, phase: 4 as const, title: "Day 17: Requesting API Data (requests & JSON)", startSec: 36000, endSec: 37800, startLabel: "10:00:00", endLabel: "10:30:00", chapters: [26, 28], pp: [17, 19], runMode: "pyodide" as const },
    { day: 18, phase: 4 as const, title: "Day 18: PyQt5 GUI Windows, Labels & Layouts", startSec: 37800, endSec: 39600, startLabel: "10:30:00", endLabel: "11:00:00", chapters: [29], pp: [], runMode: "vscode" as const },
    { day: 19, phase: 4 as const, title: "Day 19: PyQt5 Buttons, Inputs & Styling", startSec: 39600, endSec: 41400, startLabel: "11:00:00", endLabel: "11:30:00", chapters: [29], pp: [], runMode: "vscode" as const },
    { day: 20, phase: 4 as const, title: "Day 20: Capstone Desktop App (Digital Clock / Weather / Flask)", startSec: 41400, endSec: 43200, startLabel: "11:30:00", endLabel: "12:00:00", chapters: [26, 30], pp: [], runMode: "vscode" as const },
  ].map((stub) => ({
    day: stub.day,
    phase: stub.phase,
    title: stub.title,
    timeRangeLabel: `${stub.startLabel} – ${stub.endLabel}`,
    isPlaceholder: true,
    topics: [
      {
        id: `d${stub.day}-placeholder`,
        day: stub.day,
        title: stub.title.replace(/^Day \d+:\s*/, ""),
        subtitle:
          stub.runMode === "vscode"
            ? "Desktop / native runtime chapter — best executed locally in VS Code"
            : "Scaffolded curriculum chapter ready for practice & customization",
        startSec: stub.startSec,
        endSec: stub.endSec,
        startLabel: stub.startLabel,
        endLabel: stub.endLabel,
        runMode: stub.runMode,
        vscodeReason:
          stub.runMode === "vscode"
            ? "Requires native desktop windowing or local server sockets (PyQt5 / pygame / Flask), which cannot open GUI windows inside Pyodide WebAssembly."
            : undefined,
        practicePythonIds: stub.pp,
        thirtyDaysChapters: stub.chapters,
        defaultStdin: "",
        isPlaceholder: true,
        starterCode:
          stub.runMode === "vscode"
            ? `# ${stub.title} (Run in VS Code)\nimport sys\nfrom PyQt5.QtWidgets import QApplication, QMainWindow, QLabel\n\napp = QApplication(sys.argv)\nwindow = QMainWindow()\nwindow.setWindowTitle("Pylearn Desktop Window")\nwindow.setGeometry(200, 200, 480, 320)\nlabel = QLabel("Hello from PyQt5!", window)\nlabel.move(160, 140)\nwindow.show()\nsys.exit(app.exec_())`
            : `# ${stub.title}\n# Scaffolded Day ${stub.day} workspace\ndef main():\n    print("Ready for ${stub.title}")\n\nif __name__ == "__main__":\n    main()`,
        visualizerPreset: {
          id: `vis-d${stub.day}`,
          title: `${stub.title} Trace`,
          description: "Quick function/object execution trace for this chapter.",
          code: `def greet(topic):\n    items = [topic, "ready"]\n    return items\n\nresult = greet("Day ${stub.day}")\nprint(result)`,
        },
        miniProject: {
          title: `Day ${stub.day} Capstone Exercise`,
          summary: `Build a standalone script applying the concepts from ${stub.title}.`,
          requirements: [
            `Review the video segment (${stub.startLabel} – ${stub.endLabel}).`,
            "Implement clean, modular Python code.",
            "Test edge cases in the console or VS Code.",
          ],
          stretchGoal: "Refactor your solution with type annotations and docstrings.",
          starterCode: `# Day ${stub.day} Mini-Project\nprint("Implementing Day ${stub.day}...")`,
        },
      },
    ],
  })),
];

export const ALL_TOPICS: CurriculumTopic[] = CURRICULUM_DAYS.flatMap(
  (d) => d.topics
);

export function getTopicById(id: string): CurriculumTopic {
  return ALL_TOPICS.find((t) => t.id === id) ?? ALL_TOPICS[0];
}
