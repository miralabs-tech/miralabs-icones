# The proved checker

> A small program that says yes to a drawing only when the drawing keeps its three laws, with a proof of that in [Lean](https://lean-lang.org).

`bun run audit` measures the drawings: it samples the curves and counts pixels. The checker works on exact fractions, on the curves themselves. When it accepts a drawing, the laws hold on every point of every curve and in every weight at once, not on samples.

You do not need any of this to draw an icon. It reads the strokes of both sets, the default drawings (`src/data.ts`) and the round ones (`src/data.round.ts`), and prints for each symbol what it was not given.

## What is proved

The ink of a stroke of width `w` is the set of points at `w / 2` or less from its centre line. Everything follows from that.

`check_sound` in [`Soundness.lean`](./Proofs/Soundness.lean): if `check` accepts a drawing, the drawing is `Lawful`. [`Laws.lean`](./Proofs/Laws.lean) says what `Lawful` means, and it is the file to read first:

1. **Ends.** The free end of a line lands on a line (0.08 at most), crosses it and goes on for 1.25 or more, or stays 1.99 away from it. An end that lands sticks out by 0.08 at most in every weight. An end that stays clear leaves `1.99 - w` of white: 0.49 in Regular.
2. **Whites.** The point given for each closed white is 1.33 away from every line, or more. A disc around it stays white in every weight: radius 0.58 in Regular, 0.13 in Bold.
3. **Margins.** The centre lines stay between 1.74 and 22.26, so the ink stays in the square of 24 up to a width of 3.48.

**With flat ends**, as in the default drawings, laws 2 and 3 hold as they are: `check_sound_flat` proves it. A flat pen paints a bar of length `w` across the line at each of its points (`flatInk`), and that bar stays in the ink of a round pen. Law 1 speaks of the centre lines and of round caps: for a flat end, it says that its middle lands on the other line, not that its two corners are covered.

The measures are at the top of [`Checker.lean`](./Proofs/Checker.lean). Two of them, 1.99 and 1.74, are 0.01 below the 2 and 1.75 of `CONTRIBUTING.md`, to leave room for the rounding described below.

A line runs along cubic curves, and a curve stays in every convex shape that holds its four control points. So the checker only tests control points, and cuts a curve in two when they are not enough. `scripts/certify.ts` searches for the places where ends land and for the points in the whites. Nobody has to trust it: a wrong place is refused.

A refusal is not a proof of a defect. It says that no proof was found.

## What is not proved

- **The list of whites.** `certify.ts` finds them on a picture, in Thin and in Regular. The checker proves each white of the list, not that the list is complete.
- **The parts that are not strokes.** The checker prints them, symbol by symbol, and a symbol made of them only is `nothing read`: it is not proved.
  - `corner`: a mitred join adds a point that no pen paints, and it reaches further than a round one. Every turn of more than 1° counts, in the default drawings.
  - `outline`: the layers `po` and `co`, with the cut ends, the letters and the signs.
  - `surface`: the layer `f`. A filled part could cover a white.
  - `weighted stroke`: a stroke whose place follows the weight, written `[a k]`.
- **The layer `h` and the shape `fill`.** They are not looked at, and nothing prints it.
- **The way from the SVG paths to the numbers.** `svgpath` reads the paths and turns each arc into cubic curves, 0.003 away from the arc at most in this set. Coordinates are rounded to 1/10000.
- **The renderer.** It has to paint a round stroke as the points at `w / 2` or less from its centre line, and a flat one as the bars of `flatInk`, plus its corners.
- **The program around the proof.** [`Main.lean`](./Main.lean) reads the numbers and prints the verdict. Lean compiles `check` to machine code.

The proof itself rests on Lean and on its three usual axioms. The build fails if another one slips in.

## Run it

Install [elan](https://github.com/leanprover/elan), which brings the right version of Lean. The first run downloads several gigabytes.

```sh
bun scripts/certify.ts drawings.txt   # from the root: the drawings and their certificates
cd proofs
lake exe cache get                    # Mathlib, already built
lake build                            # checks the proofs and builds the checker
lake exe check ../drawings.txt        # prints what is refused; exits 1 if anything is
```

| File | Content |
| --- | --- |
| `Proofs/Laws.lean` | what a lawful drawing is, on real points |
| `Proofs/Checker.lean` | the program that decides |
| `Proofs/Geometry.lean` | what is true of curves and of ink |
| `Proofs/Soundness.lean` | the checker is right |
| `Main.lean` | reads the file, prints the verdict |
