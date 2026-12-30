import Mathlib.Analysis.Calculus.Deriv.Add
import Mathlib.Analysis.Calculus.Deriv.Mul
import Mathlib.Analysis.Calculus.Deriv.Pow
import Proofs.Laws

/-!
# The geometry

What is true of curves and of ink, whatever the checker does with it.
-/

open Set Metric

/-! ## Distances and coordinates -/

@[simp] theorem Point.real_zero (p : Point) : p.real 0 = p.x := rfl
@[simp] theorem Point.real_one (p : Point) : p.real 1 = p.y := rfl

theorem dist_eq (x y : Plane) : dist x y = √((x 0 - y 0) ^ 2 + (x 1 - y 1) ^ 2) := by
  simp [EuclideanSpace.dist_eq, Real.dist_eq, sq_abs]

theorem dist_le_of_sq {x y : Plane} {r : ℝ} (hr : 0 ≤ r)
    (h : (x 0 - y 0) ^ 2 + (x 1 - y 1) ^ 2 ≤ r ^ 2) : dist x y ≤ r := by
  rw [dist_eq]; exact Real.sqrt_le_iff.2 ⟨hr, h⟩

theorem le_dist_of_sq {x y : Plane} {r : ℝ}
    (h : r ^ 2 ≤ (x 0 - y 0) ^ 2 + (x 1 - y 1) ^ 2) : r ≤ dist x y := by
  rw [dist_eq]; exact Real.le_sqrt_of_sq_le h

/-! ## A curve and its control points -/

/-- A curve stays in every convex set that holds its four control points. -/
theorem Piece.real_mem_of_convex {K : Set Plane} (hK : Convex ℝ K) {k : Piece}
    (h : ∀ p ∈ k.points, p.real ∈ K) {t : ℝ} (ht : t ∈ Icc (0 : ℝ) 1) : k.real t ∈ K := by
  obtain ⟨h0, h1⟩ := ht
  have h1' : 0 ≤ 1 - t := by linarith
  have := hK.sum_mem (t := Finset.univ)
    (w := ![(1 - t) ^ 3, 3 * (1 - t) ^ 2 * t, 3 * (1 - t) * t ^ 2, t ^ 3])
    (z := ![k.a.real, k.b.real, k.c.real, k.d.real])
    (by intro i _; fin_cases i <;> simp <;> positivity)
    (by simp [Fin.sum_univ_four]; ring)
    (by intro i _; fin_cases i <;> simp <;> apply h <;> simp [Piece.points])
  simpa [Fin.sum_univ_four, Piece.real] using this

/-- What a round pen paints along a convex set is convex. -/
theorem convex_ink {γ : Set Plane} (h : Convex ℝ γ) (w : ℝ) : Convex ℝ (ink w γ) := by
  rintro x ⟨x', hx', hx⟩ y ⟨y', hy', hy⟩ a b ha hb hab
  refine ⟨a • x' + b • y', h hx' hy' ha hb hab, ?_⟩
  calc dist (a • x + b • y) (a • x' + b • y')
      ≤ dist (a • x) (a • x') + dist (b • y) (b • y') := dist_add_add_le _ _ _ _
    _ = a * dist x x' + b * dist y y' := by
        rw [dist_smul₀, dist_smul₀, Real.norm_of_nonneg ha, Real.norm_of_nonneg hb]
    _ ≤ a * (w / 2) + b * (w / 2) := by gcongr
    _ = w / 2 := by rw [← add_mul, hab, one_mul]

/-- If the four control points of a curve are at `ε` from a segment, or closer, so is each of its points. -/
theorem Piece.near_segment (k : Piece) (p q : Plane) (ε : ℝ)
    (h : ∀ c ∈ k.points, ∃ y ∈ segment ℝ p q, dist c.real y ≤ ε) :
    ∀ t ∈ Icc (0 : ℝ) 1, ∃ y ∈ segment ℝ p q, dist (k.real t) y ≤ ε := by
  intro t ht
  have := Piece.real_mem_of_convex (convex_ink (convex_segment p q) (2 * ε)) (k := k)
    (by simpa [ink] using h) ht
  simpa [ink] using this

/-- A piece with its handles on its two ends runs over a segment, and over all of it. -/
theorem Piece.real_segment (a d : Point) :
    (Piece.mk a a d d).real '' Icc (0 : ℝ) 1 = segment ℝ a.real d.real := by
  have run : ∀ t, (Piece.mk a a d d).real t = a.real + (3 * t ^ 2 - 2 * t ^ 3) • (d.real - a.real) := by
    intro t; ext i; simp [Piece.real]; ring
  refine Subset.antisymm ?_ fun x hx => ?_
  · rintro _ ⟨t, ht, rfl⟩
    exact Piece.real_mem_of_convex (convex_segment _ _)
      (by simp [Piece.points, left_mem_segment, right_mem_segment]) ht
  · rw [segment_eq_image'] at hx
    obtain ⟨s, hs, rfl⟩ := hx
    have : Continuous fun t : ℝ => 3 * t ^ 2 - 2 * t ^ 3 := by fun_prop
    obtain ⟨t, ht, hts⟩ := intermediate_value_Icc zero_le_one this.continuousOn
      (show s ∈ Icc _ _ by constructor <;> norm_num <;> [exact hs.1; exact hs.2])
    exact ⟨t, ht, by rw [run]; simp only at hts; rw [hts]⟩

/-! ## The ink in every weight -/

/-- If the tip is at `r` from `γ`, or closer, its round cap sticks out of the ink of `γ` by `r` at most. -/
theorem cap_lands {tip y : Plane} {γ : Set Plane} {r : ℝ} (hy : y ∈ γ) (h : dist tip y ≤ r) :
    ∀ w ≥ 0, ∀ x ∈ closedBall tip (w / 2), ∃ z ∈ ink w γ, dist x z ≤ r := by
  intro w hw x hx
  refine ⟨x + (y - tip), ⟨y, hy, ?_⟩, ?_⟩
  · have : x + (y - tip) - y = x - tip := by abel
    rw [dist_eq_norm, this, ← dist_eq_norm]; exact hx
  · have : x - (x + (y - tip)) = tip - y := by abel
    rw [dist_eq_norm, this, ← dist_eq_norm]; exact h

/-- If the tip is at `r` from `γ`, or farther, its round cap and the ink of `γ` are `r - w` apart, or more. -/
theorem cap_stays_clear {tip : Plane} {γ : Set Plane} {r : ℝ} (h : ∀ y ∈ γ, r ≤ dist tip y) :
    ∀ w ≥ 0, ∀ x ∈ closedBall tip (w / 2), ∀ y ∈ ink w γ, r - w ≤ dist x y := by
  rintro w - x hx y ⟨z, hz, hyz⟩
  have h1 := h z hz
  have h2 := dist_triangle4 tip x y z
  rw [mem_closedBall, dist_comm] at hx
  linarith

/-- If `q` is at `r` from `γ`, or farther, the disc of radius `r - w / 2` around `q` has no ink of `γ`. -/
theorem disc_stays_white {q : Plane} {γ : Set Plane} {r : ℝ} (h : ∀ y ∈ γ, r ≤ dist q y) (w : ℝ) :
    Disjoint (ball q (r - w / 2)) (ink w γ) := by
  rw [Set.disjoint_left]
  rintro x hx ⟨y, hy, hxy⟩
  have h1 := h y hy
  have h2 := dist_triangle q x y
  rw [mem_ball, dist_comm] at hx
  linarith

/-- A coordinate differs by the distance at most. -/
theorem coord_le_dist (x y : Plane) (i : Fin 2) : |x i - y i| ≤ dist x y := by
  rw [dist_eq]
  apply Real.abs_le_sqrt
  fin_cases i <;> simp <;> positivity

/-- If a line keeps a margin, its ink stays in the square in every weight up to twice this margin. -/
theorem ink_stays_in {γ : Set Plane} {m : ℝ} (h : ∀ y ∈ γ, ∀ i, y i ∈ Icc m (24 - m)) :
    ∀ w ∈ Icc (0 : ℝ) (2 * m), ∀ x ∈ ink w γ, ∀ i, x i ∈ Icc (0 : ℝ) 24 := by
  rintro w ⟨-, hw⟩ x ⟨y, hy, hxy⟩ i
  have h1 := h y hy i
  have h2 := abs_le.1 ((coord_le_dist x y i).trans hxy)
  constructor <;> linarith [h1.1, h1.2, h2.1, h2.2]

/-! ## Cutting a curve -/

/-- Going along a piece the other way. -/
theorem Piece.real_flip (k : Piece) (t : ℝ) : k.flip.real t = k.real (1 - t) := by
  ext i; simp [Piece.real, Piece.flip]; ring

/-- A line drawn the other way has the same points. -/
theorem Line.real_flip (l : Line) : l.flip.real = l.real := by
  have half : ∀ l : Line, l.flip.real ⊆ l.real := by
    rintro l x ⟨i, k, t, hk, ht, -, rfl⟩
    obtain ⟨m, hm, rfl⟩ : ∃ m ∈ l, m.flip = k := by simpa [Line.flip] using List.mem_of_getElem? hk
    obtain ⟨j, hj⟩ := List.getElem?_of_mem hm
    exact ⟨j, m, 1 - t, hj, ⟨by linarith [ht.2], by linarith [ht.1]⟩, trivial, (Piece.real_flip m t).symm⟩
  refine (half l).antisymm ?_
  have := half l.flip
  rwa [show l.flip.flip = l by simp [Line.flip, List.map_reverse, Function.comp_def, Piece.flip]] at this

/-- The part of a piece before `s` is this piece, run up to `s`. -/
theorem Piece.real_before (k : Piece) (s : ℚ) (t : ℝ) : (k.before s).real t = k.real (s * t) := by
  ext i; fin_cases i <;> simp [Piece.real, Piece.before, between] <;> ring

/-- The part of a piece after `s` is this piece, run from `s` on. -/
theorem Piece.real_after (k : Piece) (s : ℚ) (t : ℝ) : (k.after s).real t = k.real (s + (1 - s) * t) := by
  rw [Piece.after, Piece.real_flip, Piece.real_before, Piece.real_flip]
  congr 1; push_cast; ring

theorem Piece.real_at_zero (k : Piece) : k.real 0 = k.a.real := by simp [Piece.real]
theorem Piece.real_at_one (k : Piece) : k.real 1 = k.d.real := by simp [Piece.real]

/-! ## A flat tip -/

/-- `Piece.speed` is the derivative of the curve, as its name says. -/
theorem Piece.hasDerivAt (k : Piece) (t : ℝ) : HasDerivAt k.real (k.speed t) t := by
  have h1 : HasDerivAt (fun t : ℝ => 1 - t) (-1) t := by simpa using (hasDerivAt_id t).const_sub 1
  have h0 := hasDerivAt_id t
  have := ((((h1.pow 3).smul_const k.a.real).add
    ((((h1.pow 2).const_mul 3).mul h0).smul_const k.b.real)).add
    (((h1.const_mul 3).mul (h0.pow 2)).smul_const k.c.real)).add ((h0.pow 3).smul_const k.d.real)
  refine this.congr_deriv ?_
  simp only [Piece.speed, Pi.pow_apply, id]
  push_cast
  module

/-- A flat tip paints nothing that a round one of the same width does not. -/
theorem flatInk_subset (w : ℝ) (l : Line) : flatInk w l ⊆ ink w l.real := by
  rintro x ⟨i, k, t, hk, ht, -, hx⟩
  exact ⟨k.real t, ⟨i, k, t, hk, ht, trivial, rfl⟩, hx⟩
