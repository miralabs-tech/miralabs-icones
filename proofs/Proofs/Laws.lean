import Mathlib.Analysis.InnerProductSpace.PiL2
import Proofs.Checker

/-!
# The laws

What a lawful drawing is, on the real points of its curves and in every weight. Nothing here is computed:
these are the statements to read before trusting the checker.
-/

open Set Metric

/-- The plane, with its usual distance. -/
abbrev Plane := EuclideanSpace ℝ (Fin 2)

noncomputable section

/-- The point of the plane that has these coordinates. -/
def Point.real (p : Point) : Plane := !₂[(p.x : ℝ), (p.y : ℝ)]

/-- The point of a cubic Bézier curve at the parameter `t`. -/
def Piece.real (k : Piece) (t : ℝ) : Plane :=
  (1 - t) ^ 3 • k.a.real + (3 * (1 - t) ^ 2 * t) • k.b.real + (3 * (1 - t) * t ^ 2) • k.c.real + t ^ 3 • k.d.real

/-- The points of a line whose piece number and parameter satisfy `P`. -/
def Line.part (l : Line) (P : ℕ → ℝ → Prop) : Set Plane :=
  {x | ∃ i k t, l[i]? = some k ∧ t ∈ Icc (0 : ℝ) 1 ∧ P i t ∧ k.real t = x}

/-- All the points of a l. -/
def Line.real (l : Line) : Set Plane := l.part fun _ _ => True

/-- The points of a line up to a place. -/
def Line.realBefore (l : Line) (p : Place) : Set Plane :=
  l.part fun i t => i < p.piece ∨ i = p.piece ∧ t ≤ p.t

/-- The points of a line from a place on. -/
def Line.realAfter (l : Line) (p : Place) : Set Plane :=
  l.part fun i t => p.piece < i ∨ i = p.piece ∧ (p.t : ℝ) ≤ t

/-- `x` is the point of a line at a place. -/
def Line.IsAt (l : Line) (p : Place) (x : Plane) : Prop :=
  ∃ k, l[p.piece]? = some k ∧ (p.t : ℝ) ∈ Icc (0 : ℝ) 1 ∧ k.real p.t = x

/-- What a pen of width `w` with a round tip paints when it follows `γ`. -/
def ink (w : ℝ) (γ : Set Plane) : Set Plane := {x | ∃ y ∈ γ, dist x y ≤ w / 2}

/-! ## A pen with a flat tip -/

/-- The derivative of a piece at the parameter `t`. -/
def Piece.speed (k : Piece) (t : ℝ) : Plane :=
  (3 * (1 - t) ^ 2) • (k.b.real - k.a.real) + (6 * (1 - t) * t) • (k.c.real - k.b.real) +
    (3 * t ^ 2) • (k.d.real - k.c.real)

open Classical in
/-- Where a piece heads at `t`. A segment has its handles on its two ends, so it has no speed there:
it heads from its start to its stop. -/
def Piece.heading (k : Piece) (t : ℝ) : Plane :=
  if k.speed t = 0 then k.d.real - k.a.real else k.speed t

/-- What a pen of width `w` with a flat tip paints when it follows a line: at each point, the bar of length `w`
across the line. The point that a mitred join adds to a corner is not in it. -/
def flatInk (w : ℝ) (l : Line) : Set Plane :=
  {x | ∃ (i : ℕ) (k : Piece) (t : ℝ), l[i]? = some k ∧ t ∈ Icc (0 : ℝ) 1 ∧
    inner ℝ (x - k.real t) (k.heading t) = 0 ∧ dist x (k.real t) ≤ w / 2}

/-! ## Law 1: the ends -/

/-- In every weight, the round cap of the end stays in the ink of `γ`, or sticks out of it by `landed` at most. -/
def Lands (tip : Plane) (γ : Set Plane) : Prop :=
  ∀ w ≥ 0, ∀ x ∈ closedBall tip (w / 2), ∃ y ∈ ink w γ, dist x y ≤ landed

/-- In every weight `w`, the round cap of the end and the ink of `γ` are `clear - w` apart, or more. -/
def StaysClear (tip : Plane) (γ : Set Plane) : Prop :=
  ∀ w ≥ 0, ∀ x ∈ closedBall tip (w / 2), ∀ y ∈ ink w γ, clear - w ≤ dist x y

/-- The end meets `γ` at the place `here`, close to its point `y`, and goes on for `crossed` or more.
Between the two it is never farther from `γ` than its tip, give or take `stray`. -/
def Crosses (tip : Plane) (l : Line) (here : Place) (γ : Set Plane) (y : Plane) : Prop :=
  y ∈ γ ∧ (∃ x, l.IsAt here x ∧ dist x y ≤ landed ∧ crossed ≤ dist tip x) ∧
  ∀ z ∈ l.realBefore here, ∃ p ∈ γ, ∀ q ∈ γ, dist z p ≤ dist tip q + stray

/-- `p` is where the line gets clear of its own tip. -/
def Leaves (tip : Plane) (l : Line) (p : Place) : Prop :=
  (∃ x, l.IsAt p x ∧ clear ≤ dist tip x) ∧ ∀ x ∈ l.realBefore p, dist tip x ≤ clear + landed

/-- Once clear of its tip, the line stays clear of it, or meets the end again: it lets the end land on it,
or the end crosses it, somewhere else than where it left. -/
def KeepsOff (tip : Plane) (l : Line) (p : Place) : Prop :=
  StaysClear tip (l.realAfter p) ∨
  ∃ here y, l.realBefore here ⊆ l.realBefore p ∧ Crosses tip l here (l.realAfter p) y ∧
    ∃ x, l.IsAt p x ∧ stray ≤ dist x y

/-- An end lands on a line, its own or another one, or else it crosses or stays clear of every line. -/
def EndLawful (tip : Plane) (l : Line) (others : List Line) : Prop :=
  (∃ other ∈ others, Lands tip other.real) ∨
  (∃ p, Leaves tip l p ∧ Lands tip (l.realAfter p)) ∨
  (((∀ x ∈ l.real, dist tip x ≤ clear + landed) ∨ ∃ p, Leaves tip l p ∧ KeepsOff tip l p) ∧
    ∀ other ∈ others, StaysClear tip other.real ∨ ∃ here y, Crosses tip l here other.real y)

/-- A line is in one go. It is a dot, or it is closed, or its two ends are lawful. -/
def LineLawful (l : Line) (others : List Line) : Prop :=
  (∀ i k m, l[i]? = some k → l[i + 1]? = some m → k.real 1 = m.real 0) ∧
  ∀ first last, l.head? = some first → l.getLast? = some last →
    (∀ x ∈ l.real, dist (first.real 0) x ≤ dot) ∨ first.real 0 = last.real 1 ∨
    EndLawful (first.real 0) l others ∧ EndLawful (last.real 1) l.flip others

/-! ## The three laws together -/

/-- A drawing that keeps the three laws. -/
structure Lawful (d : Drawing) : Prop where
  /-- Law 1, for each line and all the others. -/
  ends : ∀ i l, d.lines[i]? = some l → LineLawful l (d.lines.eraseIdx i)
  /-- Law 2: in every weight `w`, no line paints closer than `white - w / 2` to the middle of a white. -/
  whites : ∀ q ∈ d.whites, ∀ l ∈ d.lines, ∀ w ≥ 0, Disjoint (ball q.real (white - w / 2)) (ink w l.real)
  /-- Law 3: in every weight up to twice the margin, the ink stays in the square of 24. -/
  margins : ∀ l ∈ d.lines, ∀ w ∈ Icc (0 : ℝ) (2 * margin), ∀ x ∈ ink w l.real, ∀ i, x i ∈ Icc (0 : ℝ) 24

/-- Laws 2 and 3 for a drawing whose strokes have flat ends. -/
structure FlatLawful (d : Drawing) : Prop where
  whites : ∀ q ∈ d.whites, ∀ l ∈ d.lines, ∀ w ≥ 0, Disjoint (ball q.real (white - w / 2)) (flatInk w l)
  margins : ∀ l ∈ d.lines, ∀ w ∈ Icc (0 : ℝ) (2 * margin), ∀ x ∈ flatInk w l, ∀ i, x i ∈ Icc (0 : ℝ) 24

end
