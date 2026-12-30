/-!
# The checker

Everything that decides is in this file, on exact fractions. It searches for nothing: the places come from
a certificate that nobody has to trust. `Proofs/Soundness.lean` proves that `check` never says yes to a
drawing that breaks a law of `Proofs/Laws.lean`.
-/

/-- A point of the grid of 24, with exact coordinates. -/
structure Point where
  x : Rat
  y : Rat
deriving DecidableEq

/-- A piece of line: a cubic Bézier curve from `a` to `d`. A segment has its handles on its two ends. -/
structure Piece where
  a : Point
  b : Point
  c : Point
  d : Point

/-- A line is drawn in one go, piece after piece. -/
abbrev Line := List Piece

/-- The lines of a symbol, and a point in each white area that they close. -/
structure Drawing where
  lines : List Line
  whites : List Point

/-- A place on a line: the number of a piece, and a parameter between 0 and 1. -/
structure Place where
  piece : Nat
  t : Rat

/-! ## The measures of the laws, in units of the grid -/

/-- An end that lands is this close to the other line, or closer. -/
def landed : Rat := 8 / 100
/-- An end that stays clear is this far from the other line, or farther. -/
def clear : Rat := 199 / 100
/-- An end that crosses goes on for this long, or longer. -/
def crossed : Rat := 125 / 100
/-- Between its tip and the crossing, an end never goes farther from the line than its tip by more than this. -/
def stray : Rat := 1 / 4
/-- The middle of a white is this far from every line, or farther. -/
def white : Rat := 124 / 100
/-- The lines keep this margin on the four sides. -/
def margin : Rat := 174 / 100
/-- A line that stays this close to its start is a dot. It has no ends. -/
def dot : Rat := 1 / 4

/-! ## Moving along a curve -/

/-- The point at `t` of the way from `p` to `q`. -/
def between (t : Rat) (p q : Point) : Point := ⟨p.x + t * (q.x - p.x), p.y + t * (q.y - p.y)⟩

/-- The part of a piece before the parameter `t`, by de Casteljau's construction. -/
def Piece.before (t : Rat) (k : Piece) : Piece :=
  let ab := between t k.a k.b
  let bc := between t k.b k.c
  let cd := between t k.c k.d
  let abc := between t ab bc
  ⟨k.a, ab, abc, between t abc (between t bc cd)⟩

/-- The same piece, drawn the other way. -/
def Piece.flip (k : Piece) : Piece := ⟨k.d, k.c, k.b, k.a⟩

/-- The part of a piece after the parameter `t`. -/
def Piece.after (t : Rat) (k : Piece) : Piece := (k.flip.before (1 - t)).flip

/-- The same line, drawn the other way. -/
def Line.flip (line : Line) : Line := (line.map Piece.flip).reverse

/-- The part of a line before a place. -/
def Line.before (line : Line) (p : Place) : Line :=
  line.take p.piece ++ (line[p.piece]?.map (Piece.before p.t)).toList

/-- The part of a line after a place. -/
def Line.after (line : Line) (p : Place) : Line :=
  (line[p.piece]?.map (Piece.after p.t)).toList ++ line.drop (p.piece + 1)

/-- The point of a line at a place. -/
def Line.at (line : Line) (p : Place) : Option Point :=
  if 0 ≤ p.t ∧ p.t ≤ 1 then line[p.piece]?.map fun k => (k.before p.t).d else none

def Place.upTo (p q : Place) : Bool := p.piece < q.piece || (p.piece == q.piece && p.t ≤ q.t)

/-- Points of a line, close enough to one another to tell how far it is. -/
def Line.samples (line : Line) : List Point :=
  line.flatMap fun k => (List.range 33).map fun i => (k.before (i / 32 : Rat)).d

/-! ## Tests on the four control points of a piece -/

def Piece.points (k : Piece) : List Point := [k.a, k.b, k.c, k.d]

/-- The square of the distance of two points. -/
def square (p q : Point) : Rat := (p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)

def within (r : Rat) (p q : Point) : Bool := 0 ≤ r && square p q ≤ r * r
def beyond (r : Rat) (p q : Point) : Bool := r * r ≤ square p q

/-- From `p` and in the direction `n`, the point `q` is at least `r` ahead. -/
def ahead (r : Rat) (p n q : Point) : Bool :=
  let along := n.x * (q.x - p.x) + n.y * (q.y - p.y)
  0 ≤ along && r * r * (n.x * n.x + n.y * n.y) ≤ along * along

/-- The directions worth a try to tell a piece from a point. Any list would do. -/
def directions (p : Point) (k : Piece) : List Point :=
  let n : Point := ⟨k.a.y - k.d.y, k.d.x - k.a.x⟩
  [n, ⟨-n.x, -n.y⟩, ⟨k.a.x - p.x, k.a.y - p.y⟩, ⟨k.d.x - p.x, k.d.y - p.y⟩]

/-- The four control points are beyond a straight border at `r` from `p`. -/
def apart (r : Rat) (p : Point) (k : Piece) : Bool :=
  (directions p k).any fun n => (n.x != 0 || n.y != 0) && k.points.all (ahead r p n)

/-- The four control points are at `r` from `p`, or closer. -/
def around (r : Rat) (p : Point) (k : Piece) : Bool := k.points.all (within r p)

/-- The four control points keep the margin. -/
def framed (k : Piece) : Bool :=
  k.points.all fun p => margin ≤ p.x && p.x ≤ 24 - margin && margin ≤ p.y && p.y ≤ 24 - margin

/-- `test` holds on a piece, or else on its two halves, or else on their halves, and so on `n` times. -/
def halving (test : Piece → Bool) : Nat → Piece → Bool
  | 0, k => test k
  | n + 1, k => test k || (halving test n (k.before (1 / 2)) && halving test n (k.after (1 / 2)))

def everywhere (test : Piece → Bool) (line : Line) : Bool := line.all (halving test 12)

/-! ## Ends -/

/-- How the finder says that an end keeps away from a line. `reach` is a distance from that line that the
end never exceeds between its tip and the crossing. -/
inductive Answer where
  | clear
  | crosses (here there : Place) (reach : Rat)

/-- How the finder says that an end is lawful. `leaves` is where the line first gets clear of its own tip;
a line too short for that has none. -/
inductive EndProof where
  | missing
  | lands (line : Nat) (there : Place)
  | comesBack (leaves there : Place)
  | free (leaves : Option Place) (own : Answer) (others : List Answer)

/-- The end goes through `other` at `here`, close to the point `y`, and on for long enough. -/
def crosses (tip : Point) (line other : Line) (here : Place) (reach : Rat) (y : Point) : Bool :=
  let samples := other.samples
  (line.at here).any (fun x => within landed x y && beyond crossed tip x) &&
  everywhere (apart (reach - stray) tip) other &&
  everywhere (fun k => samples.any fun p => around reach p k) (line.before here)

def answered (tip : Point) (line other : Line) : Answer → Bool
  | .clear => everywhere (apart clear tip) other
  | .crosses here there reach => (other.at there).any (crosses tip line other here reach)

/-- The same for the line of the end itself, past the place where it leaves its tip. -/
def answeredOwn (tip : Point) (line : Line) (leaves : Place) : Answer → Bool
  | .clear => everywhere (apart clear tip) (line.after leaves)
  | .crosses here there reach =>
    here.upTo leaves && leaves.upTo there &&
    (line.at there).any fun y =>
      (line.at leaves).any (beyond stray y) && crosses tip line (line.after leaves) here reach y

/-- `leaves` is where the line first gets clear of its tip. -/
def leavesAt (tip : Point) (line : Line) (leaves : Place) : Bool :=
  (line.at leaves).any (beyond clear tip) && everywhere (around (clear + landed) tip) (line.before leaves)

def checkEnd (tip : Point) (line : Line) (others : List Line) : EndProof → Bool
  | .missing => false
  | .lands i there => others[i]?.any fun other => (other.at there).any (within landed tip)
  | .comesBack leaves there =>
    leavesAt tip line leaves && leaves.upTo there && (line.at there).any (within landed tip)
  | .free leaves own answers =>
    (match leaves with
      | none => everywhere (around (clear + landed) tip) line
      | some p => leavesAt tip line p && answeredOwn tip line p own) &&
    others.length == answers.length &&
    (others.zip answers).all fun (other, answer) => answered tip line other answer

/-! ## The whole drawing -/

/-- Each piece starts where the one before it stops. -/
def linked : Line → Bool
  | k :: l :: line => k.d == l.a && linked (l :: line)
  | _ => true

/-- A line is in one go, and it is a dot, or it is closed, or its two ends are lawful. -/
def checkLine (line : Line) (others : List Line) (start stop : EndProof) : Bool :=
  match line.head?, line.getLast? with
  | some first, some last =>
    linked line &&
    (line.all (around dot first.a) || first.a == last.d ||
      (checkEnd first.a line others start && checkEnd last.d line.flip others stop))
  | _, _ => true

def checkLines (d : Drawing) (ends : List (EndProof × EndProof)) : Bool :=
  (List.range d.lines.length).all fun i =>
    d.lines[i]?.any fun line => ends[i]?.any fun (start, stop) =>
      checkLine line (d.lines.eraseIdx i) start stop

def checkWhite (d : Drawing) (q : Point) : Bool := d.lines.all (everywhere (apart white q))

def checkMargins (d : Drawing) : Bool := d.lines.all (everywhere framed)

/-- The function that runs on the icons. -/
def check (d : Drawing) (ends : List (EndProof × EndProof)) : Bool :=
  checkLines d ends && d.whites.all (checkWhite d) && checkMargins d
