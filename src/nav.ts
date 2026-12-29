/** One navigation for the keyboard, the d-pad and the sticks: standarnav moves the real focus. */
import { gamepadPlugin } from "@standarx/nav/gamepad";
import { useIntent } from "@standarx/nav/react";
import { spatialPlugin } from "@standarx/nav/spatial";
import { type RefObject, useEffect, useState } from "react";

const spatial = spatialPlugin();
export const plugins = [spatial, gamepadPlugin()];

/**
 * Up and down go to the icon above or below, where a radio group alone would go to the previous or the next one.
 * The arrow keys stay in the grid, since Tab leaves it; a gamepad has no Tab, so it walks out past the last row.
 */
export function useRows(grid: RefObject<HTMLElement | null>): void {
  useIntent(
    (event) => {
      const root = grid.current;
      if (!root?.contains(document.activeElement) || (event.intent !== "moveUp" && event.intent !== "moveDown")) return false;
      root.toggleAttribute("data-snav-block", event.source === "keyboard");
      spatial.move(event.intent === "moveUp" ? "up" : "down");
      const reached = document.activeElement as HTMLInputElement;
      if (root.contains(reached)) reached.click();
      return true;
    },
    { within: grid },
  );
}

/** The section that crosses the upper part of the screen, or null above the first one. */
export function useSection(ids: readonly string[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const crossing = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) crossing.add(e.target.id);
          else crossing.delete(e.target.id);
        }
        setCurrent(ids.find((id) => crossing.has(id)) ?? null);
      },
      { rootMargin: "-30% 0px -69% 0px" },
    );
    for (const id of ids) observer.observe(document.getElementById(id) as HTMLElement);
    return () => observer.disconnect();
  }, [ids]);
  return current;
}
