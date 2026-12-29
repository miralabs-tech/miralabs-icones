import { ToggleGroup } from "@/standarui/react/components/toggle-group";
import { Symbol } from "@miralabs-tech/icones/adapters/react/Symbol.tsx";
import type { SymbolShape, SymbolWeight } from "@miralabs-tech/icones";
import down from "@miralabs-tech/icones/esm/chevron.down.js";
import { memo, useMemo, useRef, useState } from "react";
import { Copy, Icon, Item, Name, Pick, Toggle, Use } from "./controls";
import { codeFor, describe, FAMILIES, type Family, ICONS, type Icon as IconData, iconOf, type Look, search, svgOf, TARGETS, type Target, WEIGHTS } from "./icons";
import { useRows } from "./nav";
import type { SetLook } from "./site";

interface ExplorerProps {
  readonly query: string;
  readonly families: readonly string[];
  readonly widen: () => void;
  readonly reset: () => void;
  readonly name: string;
  readonly choose: (name: string) => void;
  readonly look: Look;
  readonly setLook: SetLook;
  readonly target: Target;
  readonly setTarget: (target: Target) => void;
}

const count = (n: number) => `${n} icône${n > 1 ? "s" : ""}`;

interface ShelfProps {
  readonly family: Family;
  readonly chosen: string | null;
  readonly choose: (name: string) => void;
}

/** One radio group per collection, so a choice redraws two of them and not 437 icons. They share a name: the browser holds them for one group, with one tab stop. */
const Shelf = memo(function Shelf({ family: { label, icons }, chosen, choose }: ShelfProps) {
  return (
    <div className="family">
      <h3>
        {label} <span>{icons.length}</span>
      </h3>
      <Pick className="tiles" label={label} name="icone" value={chosen} onChange={choose}>
        {icons.map((s) => (
          <Item key={s.name} value={s.name}>
            <Use name={s.name} />
            <Name of={s.name} />
          </Item>
        ))}
      </Pick>
    </div>
  );
});

export function Explorer({ query, families, widen, reset, name, choose, look, setLook, target, setTarget }: ExplorerProps) {
  const { groups, found, elsewhere } = useMemo(() => {
    const hits = new Set(search(ICONS, query));
    const open = FAMILIES.filter((f) => !families.length || families.includes(f.id));
    const groups = open
      .map((f) => {
        const icons = f.icons.filter((s) => hits.has(s));
        return icons.length === f.icons.length ? f : { ...f, icons };
      })
      .filter((f) => f.icons.length);
    const found = groups.reduce((sum, f) => sum + f.icons.length, 0);
    return { groups, found, elsewhere: hits.size - found };
  }, [query, families]);
  const index = useRef<HTMLDivElement>(null);
  useRows(index);
  const asked = query.trim();

  return (
    <div className="night-under" data-theme="tech-nuit">
      <section id="icones" className="day" data-theme="tech-jour">
        <div className="wrap block">
          <div className="head">
            <h2 className="mira-title-1" aria-live="polite">
              {count(found)}
              {asked ? ` pour « ${asked} »` : `, ${groups.length} collection${groups.length > 1 ? "s" : ""}`}
            </h2>
          </div>
          <div className="explorer">
            {found ? (
              <div ref={index} className="index" data-snav="container">
                {groups.map((g) => (
                  <Shelf key={g.id} family={g} chosen={iconOf(name)?.cat === g.id ? name : null} choose={choose} />
                ))}
              </div>
            ) : (
              <div className="empty mira-body">
                <p>{elsewhere ? `Rien dans les collections choisies, ${count(elsewhere)} ailleurs.` : "Aucune icône ne correspond."}</p>
                <button type="button" data-part="button:root" onClick={elsewhere ? widen : reset}>
                  {elsewhere ? "Chercher partout" : "Tout afficher"}
                </button>
              </div>
            )}
            <Sheet icon={iconOf(name) as IconData} look={look} setLook={setLook} target={target} setTarget={setTarget} />
          </div>
        </div>
      </section>
    </div>
  );
}

const LINES = Array.from({ length: 25 }, (_, i) => `M${i} 0V24M0 ${i}H24`).join("");
const SHAPES = [
  ["outline", "contour"],
  ["fill", "pleine"],
] as const satisfies readonly (readonly [SymbolShape, string])[];

interface SheetProps {
  readonly icon: IconData;
  readonly look: Look;
  readonly setLook: SetLook;
  readonly target: Target;
  readonly setTarget: (target: Target) => void;
}

/** The chosen icon. Beside the index on a desk; on a phone, a bar at the bottom of the screen that opens. */
function Sheet({ icon, look, setLook, target, setTarget }: SheetProps) {
  const [open, setOpen] = useState(false);
  const { label } = TARGETS.find((t) => t.id === target) as (typeof TARGETS)[number];
  return (
    <aside data-mira="arch" className="sheet" aria-label="Icône choisie" data-open={open || undefined}>
      <div data-mira="arch" className="plate" data-theme="tech-nuit">
        <svg className="lines" viewBox="-0.05 -0.05 24.1 24.1" aria-hidden="true">
          <path d={LINES} />
        </svg>
        <div key={icon.name} className="big" data-mira="cut again">
          <Use name={icon.name} />
        </div>
      </div>
      <div className="who">
        <h3>
          <Name of={icon.name} />
        </h3>
        <p className="mira-small">{icon.tags.join(", ")}</p>
      </div>
      <button type="button" className="more" data-part="button:root" aria-expanded={open} aria-controls="reglages" aria-label="Réglages de l’icône" onClick={() => setOpen(!open)}>
        <Icon of={down} />
      </button>
      <div id="reglages" className="options">
        <div className="field">
          <p>
            Variante <span>{describe({ ...look, tone: "mono" })}</span>
          </p>
          <Pick
            className="variants"
            data-snav="container"
            label="Graisse et forme"
            value={`${look.weight} ${look.shape}`}
            onChange={(v) => {
              const [weight, shape] = v.split(" ") as [SymbolWeight, SymbolShape];
              setLook({ weight, shape });
            }}
          >
            {SHAPES.flatMap(([shape, word]) =>
              WEIGHTS.map((w) => (
                <Item key={`${w.id} ${shape}`} value={`${w.id} ${shape}`}>
                  <Symbol symbol={icon} weight={w.id} shape={shape} tone={look.tone} size="24px" />
                  <span className="unseen">
                    {w.label}, {word}
                  </span>
                </Item>
              )),
            )}
          </Pick>
        </div>
        <Toggle label="Deux tons" on={look.tone === "hier"} onChange={(on) => setLook({ tone: on ? "hier" : "mono" })} />
        <ToggleGroup
          aria-label="Code à copier"
          deselectable={false}
          value={[target]}
          onValueChange={(d) => setTarget((d.value[0] as Target | undefined) ?? target)}
          options={TARGETS.map((t) => ({ value: t.id, label: t.label }))}
        />
      </div>
      <div className="take">
        <Copy idle={`Copier en ${label}`} done={`${label} copié`} text={() => codeFor(target, icon, look)} />
        <a data-part="button:root" data-variant="plain" download={`${icon.name}.svg`} href={`data:image/svg+xml,${encodeURIComponent(svgOf(icon, look))}`}>
          Télécharger
        </a>
      </div>
    </aside>
  );
}
