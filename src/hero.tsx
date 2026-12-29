import { type CSSProperties, memo, type PointerEvent, useState } from "react";
import { Choices, Name, Toggle, Use } from "./controls";
import { ICONS, type Look, WEIGHTS } from "./icons";
import paint from "./paint.svg" with { type: "text" };
import type { SetLook } from "./site";
import { type Cell, M, wall } from "./wall";

/** Every collection is spread over the whole m, instead of standing in one block of it. */
const spread = (i: number) => (i * 0.618034) % 1;
const MIXED = ICONS.map((icon, i) => ({ name: icon.name, at: spread(i) })).sort((a, b) => a.at - b.at).map((s) => s.name);

const LARGE = wall(MIXED.length);
/** A phone draws the same m with one icon out of three: all of them would be 8 px wide. */
const SMALL = wall(Math.round(MIXED.length / 3));

const Wall = memo(function Wall({ id, cells, size }: { readonly id: string; readonly cells: readonly Cell[]; readonly size: number }) {
  return (
    <svg className={id} viewBox="-5 -5 18 16.55" aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="-1" y="-1" width="10" height="9" color="#fff">
        <path d={M} fill="#fff" opacity="0.1" />
        {cells.map(({ x, y }, i) => (
          <use key={MIXED[i]} href={`#i-${MIXED[i]}`} x={(x - size / 2).toFixed(3)} y={(y - size / 2).toFixed(3)} width={size} height={size} />
        ))}
      </mask>
      <g dangerouslySetInnerHTML={{ __html: paint.replaceAll(/(id="|url\(#)/g, `$1${id}-`).replace(`url(#${id}-wall)`, `url(#${id})`) }} />
    </svg>
  );
});

interface HeroProps {
  readonly look: Look;
  readonly setLook: SetLook;
  readonly name: string;
  readonly show: (name: string) => void;
}

const FONT: Readonly<Record<string, number>> = Object.fromEntries(WEIGHTS.map((w) => [w.id, w.font]));

export function Hero({ look, setLook, name, show }: HeroProps) {
  const [pointed, setPointed] = useState<number | null>(null);
  const at = pointed === null ? undefined : LARGE[pointed];
  const seen = (pointed === null ? undefined : MIXED[pointed]) ?? name;

  const aim = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 8;
    const y = ((e.clientY - box.top) / box.height) * 6.55;
    const near = LARGE.findIndex((c) => Math.abs(c.x - x) < 0.11 && Math.abs(c.y - y) < 0.12);
    setPointed(near < 0 ? null : near);
  };

  return (
    <section className="hero" data-theme="tech-nuit">
      <div className="wrap">
        <div className="m">
          <div className="mark">
            <Wall id="wall" cells={LARGE} size={0.17} />
            <Wall id="wall-small" cells={SMALL} size={0.29} />
          </div>
          <div className="aim" onPointerMove={aim} onPointerLeave={() => setPointed(null)} onClick={() => pointed !== null && show(seen)}>
            {at ? (
              <span style={{ "--x": at.x, "--y": at.y } as CSSProperties}>
                <Use name={seen} />
              </span>
            ) : null}
          </div>
          <h1 className="name">
            Miralabs <br />
            Icônes
          </h1>
          <div className="window" aria-hidden="true">
            <Use name={seen} />
            <Name of={seen} />
          </div>
          <div className="looks">
            <Choices
              className="weights"
              label="Graisse de toutes les icônes"
              shard
              value={look.weight}
              onChange={(weight) => setLook({ weight })}
              options={WEIGHTS.map((w) => ({ value: w.id, content: w.label, style: { fontWeight: FONT[w.id] } }))}
            />
            <Toggle label="Pleines" on={look.shape === "fill"} onChange={(on) => setLook({ shape: on ? "fill" : "outline" })} />
          </div>
        </div>
        <div className="pitch">
          <p className="mira-lead">
            {ICONS.length} icônes dessinées à la main, sur une grille de 24. <span className="desk">Elles sont toutes dans le m.</span>
          </p>
          <div className="actions">
            <a href="#icones" data-part="button:root" data-variant="filled">
              Parcourir les icônes
            </a>
            <a href="#utiliser" data-part="button:root">
              Installer le paquet
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
