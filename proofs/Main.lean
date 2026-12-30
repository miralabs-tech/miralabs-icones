import Proofs.Checker

/-!
Reads the file written by `scripts/certify.ts`, one symbol a line, and prints the verdict of `check`,
with what the checker was not given. This reader is outside the proof: it turns numbers into a `Drawing`.
-/

abbrev Reader := StateT (List Int) Option

def int : Reader Int := do
  match ← get with
  | n :: rest => set rest; return n
  | [] => failure

def nat : Reader Nat := Int.toNat <$> int
/-- Coordinates and distances come in ten-thousandths. -/
def length : Reader Rat := return (← int) / 10000
def point : Reader Point := return ⟨← length, ← length⟩
def many (n : Nat) (one : Reader α) : Reader (List α) := (List.range n).mapM fun _ => one
def piece : Reader Piece := return ⟨← point, ← point, ← point, ← point⟩
def place : Reader Place := return ⟨← nat, (← int) / 4096⟩

def answer : Reader Answer := do
  if (← int) == 0 then return .clear
  return .crosses (← place) (← place) (← length)

def endProof (others : Nat) : Reader EndProof := do
  match ← int with
  | 1 => return .lands (← nat) (← place)
  | 2 => return .comesBack (← place) (← place)
  | 3 =>
    let leaves ← if (← int) == 0 then pure none else some <$> place
    return .free leaves (← answer) (← many others answer)
  | _ => return .missing

/-- The parts of a symbol that `certify.ts` leaves out: how many, and what they are. -/
def Unread := List (Nat × String)

def unread : Reader Unread := do
  let kinds := ["corner", "outline", "surface", "weighted stroke"]
  return ((← many kinds.length nat).zip kinds).filter (·.1 != 0)

def Unread.shown (parts : Unread) : String :=
  ", ".intercalate (List.map (fun (n, kind) => s!"{n} {kind}{if n == 1 then "" else "s"}") parts)

def symbol : Reader (Unread × Drawing × List (EndProof × EndProof)) := do
  let left ← unread
  let lines ← many (← nat) do many (← nat) piece
  let whites ← many (← nat) point
  let ends ← many lines.length do return (← endProof (lines.length - 1), ← endProof (lines.length - 1))
  return (left, ⟨lines, whites⟩, ends)

def shown (p : Point) : String :=
  let decimal (r : Rat) :=
    let n := (r * 100).floor.toNat
    s!"{n / 100}.{n / 10 % 10}{n % 10}"
  s!"{decimal p.x} {decimal p.y}"

/-- Why a drawing is refused, for the reader of the report only. -/
def reasons (d : Drawing) (ends : List (EndProof × EndProof)) : List String :=
  let lines := (d.lines.zip ends).zipIdx.flatMap fun ((line, start, stop), i) =>
    let others := d.lines.eraseIdx i
    if checkLine line others start stop then [] else
      match line.head?, line.getLast? with
      | some first, some last =>
        (if checkEnd first.a line others start then [] else [s!"end at {shown first.a}"]) ++
        (if checkEnd last.d line.flip others stop then [] else [s!"end at {shown last.d}"])
      | _, _ => []
  let whites := (d.whites.filter (!checkWhite d ·)).map fun q => s!"white at {shown q}"
  lines ++ whites ++ (if checkMargins d then [] else ["margins"])

def main (args : List String) : IO UInt32 := do
  let [file] := args | IO.eprintln "usage: check <file written by scripts/certify.ts>"; return 2
  let mut refused := 0
  let mut whole := 0
  let mut part := 0
  let mut nothing := 0
  let rows := (← IO.FS.lines file).toList
  for row in rows do
    let name :: numbers := row.splitOn " " | continue
    match numbers.mapM String.toInt? >>= symbol.run with
    | some ((left, d, ends), []) =>
      if !check d ends then
        refused := refused + 1
        IO.println s!"{name}: REFUSED, {", ".intercalate (reasons d ends)}"
      else if d.lines.isEmpty then
        nothing := nothing + 1
        IO.println s!"{name}: nothing read ({left.shown})"
      else if List.isEmpty left then
        whole := whole + 1
      else
        part := part + 1
        IO.println s!"{name}: not read: {left.shown}"
    | _ =>
      refused := refused + 1
      IO.println s!"{name}: REFUSED, unreadable"
  IO.println s!"{rows.length} drawings: {whole} proved whole, {part} in part, {nothing} not read, {refused} refused"
  return if refused == 0 then 0 else 1
