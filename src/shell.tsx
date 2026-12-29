import { PopoverContent, PopoverPositioner, PopoverRoot, PopoverTrigger } from "@/standarui/react/components/popover";
import { SearchField } from "@/standarui/react/components/search-field";
import { useSafeLayoutEffect as useLayoutEffect } from "@/standarui/react/use-safe-layout-effect";
import lines from "@miralabs-tech/icones/esm/line.3.horizontal.decrease.js";
import loupe from "@miralabs-tech/icones/esm/magnifyingglass.js";
import cross from "@miralabs-tech/icones/esm/xmark.js";
import { type CSSProperties, useRef, useState } from "react";
import { Checks, Icon, Use } from "./controls";
import { FAMILIES } from "./icons";
import { useSection } from "./nav";

const REPOSITORY = "https://github.com/miralabs-tech/miralabs-icones";

const Lockup = () => (
  <a className="lockup" href="https://www.miralabs.tech">
    miralabs<span>.tech</span>
  </a>
);

const SECTIONS = [
  ["icones", "Icônes"],
  ["utiliser", "Utiliser"],
] as const;
const IDS = SECTIONS.map(([id]) => id);

/** The shard slides to the section on screen. */
function Sections() {
  const list = useRef<HTMLElement>(null);
  const current = useSection(IDS);
  const [offset, setOffset] = useState(0);
  useLayoutEffect(() => {
    const link = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (link) setOffset(link.offsetLeft);
  });
  return (
    <nav ref={list} aria-label="Pages" data-part="tabs:list" style={{ "--sui-indicator-offset": `${offset}px` } as CSSProperties}>
      {SECTIONS.map(([id, label]) => (
        <a key={id} href={`#${id}`} data-part="tabs:trigger" aria-current={id === current ? "location" : undefined}>
          {label}
        </a>
      ))}
      <a href={REPOSITORY} data-part="tabs:trigger">
        GitHub
      </a>
      <span data-part="tabs:indicator" hidden={current === null} />
    </nav>
  );
}

interface FindProps {
  readonly query: string;
  readonly setQuery: (query: string) => void;
  readonly families: readonly string[];
  readonly setFamilies: (families: readonly string[]) => void;
}

const FAMILY_OPTIONS = FAMILIES.map((f) => ({
  value: f.id,
  content: (
    <>
      <Use name={f.glyph} />
      {f.label}
      <span>{f.icons.length}</span>
    </>
  ),
}));

const Find = ({ query, setQuery, families, setFamilies }: FindProps) => (
  <search className="find">
    <div className="lookup">
      <SearchField
        label="Chercher une icône"
        aria-keyshortcuts="/"
        hotkey={(e) => e.key === "/"}
        clearLabel="Effacer la recherche"
        placeholder="corbeille, arrow.up"
        icon={<Icon of={loupe} />}
        value={query}
        onValueChange={(d) => setQuery(d.value)}
        parts={{ clearTrigger: { children: <Icon of={cross} /> } }}
      />
      {query ? null : <kbd aria-hidden="true">/</kbd>}
    </div>
    <div className="filter">
      <PopoverRoot label="Collections" presentation="anchored" placement="bottom" gap={8} padding={20}>
        <PopoverTrigger data-part="button:root popover:trigger">
          <Icon of={lines} />
          <span className="word">Filtres</span>
          {families.length ? <span className="count">{families.length}</span> : null}
        </PopoverTrigger>
        <PopoverPositioner>
          <PopoverContent>
            <Checks className="families" label="Collections" value={families} onChange={setFamilies} options={FAMILY_OPTIONS} />
            <button type="button" data-part="button:root" data-variant="plain" disabled={!families.length} onClick={() => setFamilies([])}>
              Tout décocher
            </button>
          </PopoverContent>
        </PopoverPositioner>
      </PopoverRoot>
    </div>
  </search>
);

export const Header = (find: FindProps) => (
  <>
    <a href="#icones" className="skip" data-part="button:root" data-snav-ignore="">
      Aller aux icônes
    </a>
    <header className="bar" data-theme="tech-nuit">
      <div className="wrap nav">
        <Lockup />
        <Find {...find} />
        <Sections />
      </div>
    </header>
  </>
);

export const Footer = () => (
  <footer data-theme="tech-nuit">
    <div className="wrap foot">
      <Lockup />
      <nav aria-label="Pied de page">
        <a data-part="link:root" href="https://www.npmjs.com/package/@miralabs-tech/icones">
          npm
        </a>
        <a data-part="link:root" href="https://miralabs-tech.github.io/mira-sans/">
          Mira Sans, la police
        </a>
        <a data-part="link:root" href={`${REPOSITORY}/blob/main/LICENSE`}>
          Licence MIT
        </a>
        <a data-part="link:root" href={`${REPOSITORY}/blob/main/LICENSE-BRANDS`}>
          Marques de tiers
        </a>
      </nav>
    </div>
  </footer>
);
