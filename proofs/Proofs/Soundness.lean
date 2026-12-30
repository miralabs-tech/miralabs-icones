import Proofs.Geometry

/-!
# The checker is right

Each test of `Proofs/Checker.lean` says something true of the real points, and `check_sound` puts them together.
-/

open Set Metric

/-! ## Tests on control points -/

theorem within_sound {r : ℚ} {p q : Point} (h : within r p q) : dist p.real q.real ≤ r := by
  simp only [within, Bool.and_eq_true, decide_eq_true_eq] at h
  refine dist_le_of_sq (by exact_mod_cast h.1) ?_
  have := h.2
  simp only [square] at this
  simp only [Point.real_zero, Point.real_one, sq]
  exact_mod_cast this

theorem beyond_sound {r : ℚ} {p q : Point} (h : beyond r p q) : r ≤ dist p.real q.real := by
  simp only [beyond, decide_eq_true_eq] at h
  refine le_dist_of_sq ?_
  simp only [square] at h
  simp only [Point.real_zero, Point.real_one, sq]
  exact_mod_cast h

theorem around_sound {r : ℚ} {p : Point} {k : Piece} (h : around r p k) {t : ℝ} (ht : t ∈ Icc (0 : ℝ) 1) :
    dist p.real (k.real t) ≤ r := by
  rw [dist_comm]
  refine Piece.real_mem_of_convex (convex_closedBall p.real r) (fun q hq => ?_) ht
  rw [mem_closedBall, dist_comm]
  exact within_sound (List.all_eq_true.1 h q hq)

/-- The points that are at `r` from `p` or farther, seen in the direction `(a, b)`. -/
def border (a b r : ℝ) (p : Plane) : Set Plane :=
  {x | r * √(a ^ 2 + b ^ 2) ≤ a * (x 0 - p 0) + b * (x 1 - p 1)}

theorem convex_border (a b r : ℝ) (p : Plane) : Convex ℝ (border a b r p) := by
  intro x hx y hy u v hu hv huv
  obtain rfl : u = 1 - v := by linarith
  simp only [border, mem_ofPred_eq, PiLp.add_apply, PiLp.smul_apply, smul_eq_mul] at *
  nlinarith [mul_le_mul_of_nonneg_left hx hu, mul_le_mul_of_nonneg_left hy hv]

theorem le_dist_of_border {a b r : ℝ} {p x : Plane} (hab : a ≠ 0 ∨ b ≠ 0) (h : x ∈ border a b r p) :
    r ≤ dist p x := by
  have hpos : 0 < a ^ 2 + b ^ 2 := by rcases hab with h | h <;> positivity
  have hs : 0 < √(a ^ 2 + b ^ 2) := Real.sqrt_pos.2 hpos
  have cauchy : a * (x 0 - p 0) + b * (x 1 - p 1) ≤ √(a ^ 2 + b ^ 2) * dist p x := by
    rw [dist_comm, dist_eq, ← Real.sqrt_mul hpos.le]
    apply Real.le_sqrt_of_sq_le
    nlinarith [sq_nonneg (a * (x 1 - p 1) - b * (x 0 - p 0))]
  have : r * √(a ^ 2 + b ^ 2) ≤ dist p x * √(a ^ 2 + b ^ 2) := by
    rw [mul_comm (dist p x)]; exact le_trans h cauchy
  exact le_of_mul_le_mul_right this hs

theorem ahead_sound {r : ℚ} {p n q : Point} (h : ahead r p n q) : q.real ∈ border n.x n.y r p.real := by
  simp only [ahead, Bool.and_eq_true, decide_eq_true_eq] at h
  obtain ⟨h0, h1⟩ := h
  have h0' : (0 : ℝ) ≤ n.x * (q.x - p.x) + n.y * (q.y - p.y) := by exact_mod_cast h0
  have h1' : (r : ℝ) * r * (n.x * n.x + n.y * n.y) ≤
      (n.x * (q.x - p.x) + n.y * (q.y - p.y)) * (n.x * (q.x - p.x) + n.y * (q.y - p.y)) := by exact_mod_cast h1
  have hn : (0 : ℝ) ≤ (n.x : ℝ) ^ 2 + (n.y : ℝ) ^ 2 := by positivity
  refine le_trans (le_abs_self _) (abs_le_of_sq_le_sq ?_ h0')
  rw [mul_pow, Real.sq_sqrt hn]
  nlinarith

theorem apart_sound {r : ℚ} {p : Point} {k : Piece} (h : apart r p k) {t : ℝ} (ht : t ∈ Icc (0 : ℝ) 1) :
    r ≤ dist p.real (k.real t) := by
  simp only [apart, List.any_eq_true, Bool.and_eq_true, Bool.or_eq_true, bne_iff_ne] at h
  obtain ⟨n, -, hn, h⟩ := h
  refine le_dist_of_border (a := n.x) (b := n.y) (by exact_mod_cast hn) ?_
  exact Piece.real_mem_of_convex (convex_border _ _ _ _) (fun q hq => ahead_sound (List.all_eq_true.1 h q hq)) ht

theorem convex_frame (m : ℝ) : Convex ℝ {x : Plane | ∀ i, x i ∈ Icc m (24 - m)} := by
  intro x hx y hy u v hu hv huv i
  simpa using (convex_Icc m (24 - m)) (hx i) (hy i) hu hv huv

theorem framed_sound {k : Piece} (h : framed k) {t : ℝ} (ht : t ∈ Icc (0 : ℝ) 1) :
    ∀ i, k.real t i ∈ Icc (margin : ℝ) (24 - margin) := by
  refine Piece.real_mem_of_convex (convex_frame margin) (fun p hp i => ?_) ht
  have := List.all_eq_true.1 h p hp
  simp only [Bool.and_eq_true, decide_eq_true_eq] at this
  obtain ⟨⟨⟨h1, h2⟩, h3⟩, h4⟩ := this
  fin_cases i
  · exact ⟨by simpa using (by exact_mod_cast h1 : (margin : ℝ) ≤ p.x), by simpa using (by exact_mod_cast h2 : (p.x : ℝ) ≤ 24 - margin)⟩
  · exact ⟨by simpa using (by exact_mod_cast h3 : (margin : ℝ) ≤ p.y), by simpa using (by exact_mod_cast h4 : (p.y : ℝ) ≤ 24 - margin)⟩

/-! ## From a piece to a line -/

/-- What a test proves of the pieces it accepts, halving proves of the pieces it accepts. -/
theorem halving_sound {test : Piece → Bool} {P : Plane → Prop}
    (h : ∀ k, test k → ∀ t ∈ Icc (0 : ℝ) 1, P (k.real t)) :
    ∀ n k, halving test n k → ∀ t ∈ Icc (0 : ℝ) 1, P (k.real t) := by
  intro n
  induction n with
  | zero => exact h
  | succ n ih =>
    intro k hk t ht
    rw [halving, Bool.or_eq_true, Bool.and_eq_true] at hk
    rcases hk with hk | ⟨h1, h2⟩
    · exact h k hk t ht
    · rcases le_total t (1 / 2) with hle | hle
      · have := ih _ h1 (2 * t) ⟨by linarith [ht.1], by linarith⟩
        rw [Piece.real_before] at this
        convert this using 2; push_cast; ring
      · have := ih _ h2 (2 * t - 1) ⟨by linarith, by linarith [ht.2]⟩
        rw [Piece.real_after] at this
        convert this using 2; push_cast; ring

theorem everywhere_sound {test : Piece → Bool} {P : Plane → Prop}
    (h : ∀ k, test k → ∀ t ∈ Icc (0 : ℝ) 1, P (k.real t)) {l : Line} (hl : everywhere test l) :
    ∀ x ∈ l.real, P x := by
  rintro x ⟨i, k, t, hk, ht, -, rfl⟩
  exact halving_sound h 12 k (List.all_eq_true.1 hl k (List.mem_of_getElem? hk)) t ht

theorem everywhere_apart {r : ℚ} {p : Point} {l : Line} (h : everywhere (apart r p) l) :
    ∀ x ∈ l.real, r ≤ dist p.real x :=
  everywhere_sound (fun _ hk _ ht => apart_sound hk ht) h

theorem everywhere_around {r : ℚ} {p : Point} {l : Line} (h : everywhere (around r p) l) :
    ∀ x ∈ l.real, dist p.real x ≤ r :=
  everywhere_sound (fun _ hk _ ht => around_sound hk ht) h

/-! ## Places on a line -/

theorem at_sound {l : Line} {p : Place} {x : Point} (h : l.at p = some x) : l.IsAt p x.real := by
  unfold Line.at at h
  split at h
  case isTrue ht =>
    obtain ⟨k, hk, rfl⟩ := Option.map_eq_some_iff.1 h
    refine ⟨k, hk, ⟨by exact_mod_cast ht.1, by exact_mod_cast ht.2⟩, ?_⟩
    rw [← Piece.real_at_one, Piece.real_before, mul_one]
  case isFalse => cases h

theorem isAt_mem {l : Line} {p : Place} {x : Plane} (h : l.IsAt p x) : x ∈ l.real :=
  let ⟨k, hk, ht, hx⟩ := h
  ⟨p.piece, k, p.t, hk, ht, trivial, hx⟩

theorem realBefore_subset {l : Line} {p : Place} (hp : 0 ≤ p.t) : l.realBefore p ⊆ (l.before p).real := by
  rintro x ⟨i, k, t, hk, ht, hi | ⟨rfl, hle⟩, rfl⟩
  · refine ⟨i, k, t, ?_, ht, trivial, rfl⟩
    have : i < l.length := (List.getElem?_eq_some_iff.1 hk).1
    rw [Line.before, List.getElem?_append_left (by simp; omega), List.getElem?_take_of_lt hi, hk]
  · have hlt : p.piece < l.length := (List.getElem?_eq_some_iff.1 hk).1
    have hget : (l.before p)[p.piece]? = some (k.before p.t) := by
      rw [Line.before, List.getElem?_append_right (by simp)]
      simp [hk, Nat.min_eq_left hlt.le]
    have hp' : (0 : ℝ) ≤ p.t := by exact_mod_cast hp
    rcases hp'.eq_or_lt with h0 | h0
    · refine ⟨p.piece, _, 0, hget, ⟨le_rfl, zero_le_one⟩, trivial, ?_⟩
      rw [Piece.real_before, mul_zero, le_antisymm (h0 ▸ hle) ht.1]
    · refine ⟨p.piece, _, t / p.t, hget, ⟨by have := ht.1; positivity, (div_le_one h0).2 hle⟩, trivial, ?_⟩
      rw [Piece.real_before, mul_div_cancel₀ _ h0.ne']

theorem realAfter_subset {l : Line} {p : Place} (hp : p.t ≤ 1) : l.realAfter p ⊆ (l.after p).real := by
  rintro x ⟨i, k, t, hk, ht, hi | ⟨rfl, hle⟩, rfl⟩
  · have hlt : i < l.length := (List.getElem?_eq_some_iff.1 hk).1
    have hget : l[p.piece]? = some (l[p.piece]'(by omega)) := List.getElem?_eq_getElem _
    refine ⟨i - p.piece, k, t, ?_, ht, trivial, rfl⟩
    rw [Line.after, List.getElem?_append_right (by simp [hget]; omega)]
    simp only [hget, Option.map_some, Option.toList_some, List.length_singleton, List.getElem?_drop]
    rw [← hk]; congr 1; omega
  · have hget : (l.after p)[0]? = some (k.after p.t) := by simp [Line.after, hk]
    have hp' : (p.t : ℝ) ≤ 1 := by exact_mod_cast hp
    rcases hp'.eq_or_lt with h1 | h1
    · refine ⟨0, _, 0, hget, ⟨le_rfl, zero_le_one⟩, trivial, ?_⟩
      rw [Piece.real_after, mul_zero, add_zero, le_antisymm ht.2 (h1 ▸ hle), h1]
    · have h2 : (0 : ℝ) < 1 - p.t := by linarith
      refine ⟨0, _, (t - p.t) / (1 - p.t), hget, ⟨div_nonneg (by linarith) h2.le, (div_le_one h2).2 (by linarith [ht.2])⟩, trivial, ?_⟩
      rw [Piece.real_after, mul_div_cancel₀ _ h2.ne']; congr 1; ring

theorem mem_samples {l : Line} {x : Point} (h : x ∈ l.samples) : x.real ∈ l.real := by
  simp only [Line.samples, List.mem_flatMap, List.mem_map, List.mem_range] at h
  obtain ⟨k, hk, i, hi, rfl⟩ := h
  obtain ⟨n, hn⟩ := List.getElem?_of_mem hk
  have hi' : (i : ℝ) ≤ 32 := by exact_mod_cast Nat.lt_succ_iff.1 hi
  refine ⟨n, k, i / 32, hn, ⟨by positivity, by linarith⟩, trivial, ?_⟩
  rw [← Piece.real_at_one, Piece.real_before]; push_cast; rw [mul_one]

theorem after_subset {l : Line} {p : Place} (h0 : 0 ≤ p.t) (h1 : p.t ≤ 1) : (l.after p).real ⊆ l.realAfter p := by
  rintro x ⟨i, k, t, hk, ht, -, rfl⟩
  have h0' : (0 : ℝ) ≤ p.t := by exact_mod_cast h0
  have h1' : (p.t : ℝ) ≤ 1 := by exact_mod_cast h1
  rw [Line.after] at hk
  cases hp : l[p.piece]? with
  | none =>
    have : l.length ≤ p.piece := List.getElem?_eq_none_iff.1 hp
    simp [hp, List.drop_eq_nil_of_le (this.trans (Nat.le_succ _))] at hk
  | some m =>
    rcases i with _ | i
    · obtain rfl : m.after p.t = k := by simpa [hp] using hk
      refine ⟨p.piece, m, p.t + (1 - p.t) * t, hp, ⟨?_, ?_⟩, Or.inr ⟨rfl, ?_⟩, (Piece.real_after m p.t t).symm⟩
      all_goals nlinarith [ht.1, ht.2]
    · refine ⟨p.piece + 1 + i, k, t, ?_, ht, Or.inl (by omega), rfl⟩
      simpa [hp] using hk

theorem realAfter_eq {l : Line} {p : Place} (h0 : 0 ≤ p.t) (h1 : p.t ≤ 1) : (l.after p).real = l.realAfter p :=
  (after_subset h0 h1).antisymm (realAfter_subset h1)

theorem Line.IsAt.bounds {l : Line} {p : Place} {x : Plane} (h : l.IsAt p x) : 0 ≤ p.t ∧ p.t ≤ 1 :=
  let ⟨_, _, ht, _⟩ := h
  ⟨by exact_mod_cast ht.1, by exact_mod_cast ht.2⟩

theorem upTo_sound {p q : Place} (h : p.upTo q) : p.piece < q.piece ∨ p.piece = q.piece ∧ p.t ≤ q.t := by
  simpa [Place.upTo] using h

theorem realBefore_mono {l : Line} {p q : Place} (h : p.upTo q) : l.realBefore p ⊆ l.realBefore q := by
  rintro x ⟨i, k, t, hk, ht, hi, rfl⟩
  refine ⟨i, k, t, hk, ht, ?_, rfl⟩
  rcases upTo_sound h with h | ⟨h, hle⟩
  · exact Or.inl (by omega)
  · have : (p.t : ℝ) ≤ q.t := by exact_mod_cast hle
    rcases hi with hi | ⟨hi, ht'⟩
    · exact Or.inl (by omega)
    · exact Or.inr ⟨hi.trans h, ht'.trans this⟩

theorem mem_realAfter {l : Line} {p q : Place} {x : Plane} (h : p.upTo q) (hx : l.IsAt q x) : x ∈ l.realAfter p := by
  obtain ⟨k, hk, ht, hx⟩ := hx
  refine ⟨q.piece, k, q.t, hk, ht, ?_, hx⟩
  rcases upTo_sound h with h | ⟨h, hle⟩
  · exact Or.inl h
  · exact Or.inr ⟨h.symm, by exact_mod_cast hle⟩

/-! ## Law 1 -/

theorem lands_sound {tip y : Point} {γ : Set Plane} (hy : y.real ∈ γ) (h : within landed tip y) :
    Lands tip.real γ :=
  cap_lands hy (within_sound h)

theorem crosses_sound {tip y : Point} {l other : Line} {here : Place} {reach : ℚ} (hy : y.real ∈ other.real)
    (h : crosses tip l other here reach y) : Crosses tip.real l here other.real y.real := by
  simp only [crosses, Bool.and_eq_true, Option.any_eq_true] at h
  obtain ⟨⟨⟨x, hx, hxy, hlong⟩, hapart⟩, hnear⟩ := h
  have hat := at_sound hx
  refine ⟨hy, ⟨x.real, hat, within_sound hxy, beyond_sound hlong⟩, fun z hz => ?_⟩
  have near : ∀ z ∈ (l.before here).real, ∃ p ∈ other.real, dist p z ≤ reach :=
    everywhere_sound (fun k hk t ht => by
      obtain ⟨p, hp, hk⟩ := List.any_eq_true.1 hk
      exact ⟨p.real, mem_samples hp, around_sound hk ht⟩) hnear
  obtain ⟨p, hp, hzp⟩ := near z (realBefore_subset hat.bounds.1 hz)
  refine ⟨p, hp, fun q hq => ?_⟩
  have := everywhere_apart hapart q hq
  push_cast at this
  rw [dist_comm]; linarith

theorem answered_sound {tip : Point} {l other : Line} {answer : Answer} (h : answered tip l other answer) :
    StaysClear tip.real other.real ∨ ∃ here y, Crosses tip.real l here other.real y := by
  cases answer with
  | clear => exact Or.inl (cap_stays_clear (everywhere_apart h))
  | crosses here there reach =>
    obtain ⟨y, hy, h⟩ := Option.any_eq_true _ _ |>.1 h
    exact Or.inr ⟨here, y.real, crosses_sound (isAt_mem (at_sound hy)) h⟩

theorem leavesAt_sound {tip : Point} {l : Line} {p : Place} (h : leavesAt tip l p) : Leaves tip.real l p := by
  simp only [leavesAt, Bool.and_eq_true, Option.any_eq_true] at h
  obtain ⟨⟨x, hx, hfar⟩, hnear⟩ := h
  have hat := at_sound hx
  refine ⟨⟨x.real, hat, beyond_sound hfar⟩, fun z hz => ?_⟩
  have := everywhere_around hnear z (realBefore_subset hat.bounds.1 hz)
  push_cast at this; exact this

theorem answeredOwn_sound {tip : Point} {l : Line} {p : Place} {answer : Answer} (hp : Leaves tip.real l p)
    (h : answeredOwn tip l p answer) : KeepsOff tip.real l p := by
  obtain ⟨⟨_, hat, -⟩, -⟩ := hp
  have heq := realAfter_eq (l := l) hat.bounds.1 hat.bounds.2
  cases answer with
  | clear => exact Or.inl (heq ▸ cap_stays_clear (everywhere_apart h))
  | crosses here there reach =>
    simp only [answeredOwn, Bool.and_eq_true, Option.any_eq_true] at h
    obtain ⟨⟨h1, h2⟩, y, hy, ⟨x, hx, hxy⟩, h⟩ := h
    refine Or.inr ⟨here, y.real, realBefore_mono h1, ?_, x.real, at_sound hx, ?_⟩
    · rw [← heq]
      exact crosses_sound (heq ▸ mem_realAfter h2 (at_sound hy)) h
    · rw [dist_comm]; exact beyond_sound hxy

theorem checkEnd_sound {tip : Point} {l : Line} {others : List Line} {proof : EndProof}
    (h : checkEnd tip l others proof) : EndLawful tip.real l others := by
  cases proof with
  | missing => cases h
  | lands i there =>
    obtain ⟨other, ho, h⟩ := Option.any_eq_true _ _ |>.1 h
    obtain ⟨y, hy, h⟩ := Option.any_eq_true _ _ |>.1 h
    exact Or.inl ⟨other, List.mem_of_getElem? ho, lands_sound (isAt_mem (at_sound hy)) h⟩
  | comesBack leaves there =>
    simp only [checkEnd, Bool.and_eq_true, Option.any_eq_true] at h
    obtain ⟨⟨h1, h2⟩, y, hy, h⟩ := h
    exact Or.inr (Or.inl ⟨leaves, leavesAt_sound h1, lands_sound (mem_realAfter h2 (at_sound hy)) h⟩)
  | free leaves own answers =>
    simp only [checkEnd, Bool.and_eq_true, beq_iff_eq] at h
    obtain ⟨⟨h1, h2⟩, h3⟩ := h
    refine Or.inr (Or.inr ⟨?_, fun other ho => ?_⟩)
    · cases leaves with
      | none =>
        refine Or.inl fun x hx => ?_
        have := everywhere_around h1 x hx
        push_cast at this; exact this
      | some p =>
        rw [Bool.and_eq_true] at h1
        have hp := leavesAt_sound h1.1
        exact Or.inr ⟨p, hp, answeredOwn_sound hp h1.2⟩
    · obtain ⟨i, hi, rfl⟩ := List.getElem_of_mem ho
      have hmem : (others[i], answers[i]) ∈ others.zip answers := by
        rw [List.mem_iff_getElem]; exact ⟨i, by simp; omega, by simp⟩
      exact answered_sound (List.all_eq_true.1 h3 _ hmem)

/-! ## The whole drawing -/

theorem linked_sound : ∀ {l : Line}, linked l →
    ∀ i k m, l[i]? = some k → l[i + 1]? = some m → k.d = m.a
  | [], _, i, k, m, hk, _ => by simp at hk
  | [a], _, i, k, m, _, hm => by simp at hm
  | a :: b :: l, h, i, k, m, hk, hm => by
    simp only [linked, Bool.and_eq_true, beq_iff_eq] at h
    rcases i with _ | i
    · obtain rfl : a = k := by simpa using hk
      obtain rfl : b = m := by simpa using hm
      exact h.1
    · exact linked_sound h.2 i k m (by simpa using hk) (by simpa using hm)

theorem checkLine_sound {l : Line} {others : List Line} {start stop : EndProof}
    (h : checkLine l others start stop) : LineLawful l others := by
  unfold checkLine at h
  split at h
  case h_1 first last hfirst hlast =>
    simp only [Bool.and_eq_true, Bool.or_eq_true, beq_iff_eq] at h
    obtain ⟨h1, h2⟩ := h
    refine ⟨fun i k m hk hm => ?_, fun f g hf hg => ?_⟩
    · rw [Piece.real_at_one, Piece.real_at_zero, linked_sound h1 i k m hk hm]
    · obtain rfl : first = f := by rw [hfirst] at hf; exact Option.some.inj hf
      obtain rfl : last = g := by rw [hlast] at hg; exact Option.some.inj hg
      rw [Piece.real_at_zero, Piece.real_at_one]
      rcases h2 with (h2 | h2) | h2
      · refine Or.inl ?_
        rintro x ⟨i, k, t, hk, ht, -, rfl⟩
        exact around_sound (List.all_eq_true.1 h2 k (List.mem_of_getElem? hk)) ht
      · exact Or.inr (Or.inl (by rw [h2]))
      · exact Or.inr (Or.inr ⟨checkEnd_sound h2.1, checkEnd_sound h2.2⟩)
  case h_2 hno =>
    have : l = [] := by
      cases l with
      | nil => rfl
      | cons k l => exact (hno k _ rfl (List.getLast?_eq_some_getLast (List.cons_ne_nil k l))).elim
    subst this
    exact ⟨by simp, by simp⟩

/-- A drawing that the checker accepts keeps the three laws, on every real point and in every weight. -/
theorem check_sound (d : Drawing) (ends : List (EndProof × EndProof)) (h : check d ends = true) : Lawful d := by
  simp only [check, Bool.and_eq_true] at h
  obtain ⟨⟨h1, h2⟩, h3⟩ := h
  refine ⟨fun i l hl => ?_, fun q hq l hl w _ => ?_, fun l hl => ?_⟩
  · have hi : i < d.lines.length := (List.getElem?_eq_some_iff.1 hl).1
    have := List.all_eq_true.1 h1 i (List.mem_range.2 hi)
    rw [hl, Option.any_some] at this
    obtain ⟨⟨start, stop⟩, -, h⟩ := Option.any_eq_true _ _ |>.1 this
    exact checkLine_sound h
  · exact disc_stays_white (everywhere_apart (List.all_eq_true.1 (List.all_eq_true.1 h2 q hq) l hl)) w
  · exact ink_stays_in (everywhere_sound (fun _ hk _ ht => framed_sound hk ht) (List.all_eq_true.1 h3 l hl))

/-- info: 'check_sound' depends on axioms: [propext, Classical.choice, Quot.sound] -/
#guard_msgs in
#print axioms check_sound

/-- The same drawing keeps laws 2 and 3 when its strokes have flat ends. -/
theorem check_sound_flat (d : Drawing) (ends : List (EndProof × EndProof)) (h : check d ends = true) :
    FlatLawful d where
  whites q hq l hl w hw := ((check_sound d ends h).whites q hq l hl w hw).mono_right (flatInk_subset w l)
  margins l hl w hw x hx := (check_sound d ends h).margins l hl w hw x (flatInk_subset w l hx)

/-- info: 'check_sound_flat' depends on axioms: [propext, Classical.choice, Quot.sound] -/
#guard_msgs in
#print axioms check_sound_flat
