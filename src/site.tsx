import { StandaruiNavProvider } from "@/standarui/react";
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Explorer } from "./explorer";
import { Hero } from "./hero";
import { type Icon, iconOf, type Look, sheet, type Target } from "./icons";
import { plugins } from "./nav";
import { Footer, Header } from "./shell";
import { Usage } from "./usage";

export type SetLook = (change: Partial<Look>) => void;

const FIRST = "rocket";

/** Every icon of the page is drawn here once; the rest points at it. */
const Drawings = memo(function Drawings({ look }: { readonly look: Look }) {
  const drawn = useMemo(() => ({ __html: sheet(look) }), [look]);
  return <svg className="drawings" width="0" height="0" aria-hidden="true" dangerouslySetInnerHTML={drawn} />;
});

const tileOf = (name: string) => document.querySelector<HTMLInputElement>(`.tiles input[value="${name}"]`);

export function Site() {
  const [query, setQuery] = useState("");
  const [families, setFamilies] = useState<readonly string[]>([]);
  const [name, setName] = useState<string>(FIRST);
  const [look, change] = useState<Look>({ weight: "regular", shape: "outline", tone: "mono" });
  const [target, setTarget] = useState<Target>("svg");
  const setLook = useCallback<SetLook>((part) => change((was) => ({ ...was, ...part })), []);
  const asked = useDeferredValue(query);
  /** The control answers first, the 437 drawings follow. */
  const drawn = useDeferredValue(look);

  const choose = useCallback((to: string) => {
    setName(to);
    history.replaceState(null, "", `#${to}`);
  }, []);

  const reset = useCallback(() => {
    setQuery("");
    setFamilies([]);
  }, []);

  const show = useCallback(
    (to: string) => {
      reset();
      choose(to);
      requestAnimationFrame(() => tileOf(to)?.closest("label")?.scrollIntoView({ block: "center" }));
    },
    [reset, choose],
  );

  useEffect(() => {
    const follow = () => {
      const to = decodeURIComponent(location.hash.slice(1));
      if (iconOf(to)) show(to);
    };
    follow();
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, [show]);

  const find = useCallback((text: string) => {
    setQuery(text);
    if (text) document.getElementById("icones")?.scrollIntoView();
  }, []);

  const filter = useCallback((ids: readonly string[]) => {
    setFamilies(ids);
    if (ids.length) document.getElementById("icones")?.scrollIntoView();
  }, []);

  return (
    <StandaruiNavProvider plugins={plugins}>
      <div className="page" data-theme="tech-nuit">
        <Drawings look={drawn} />
        <Header query={query} setQuery={find} families={families} setFamilies={filter} />
        <main>
          <Hero look={look} setLook={setLook} name={name} show={show} />
          <Explorer
            query={asked}
            families={families}
            widen={() => setFamilies([])}
            reset={reset}
            name={name}
            choose={choose}
            look={look}
            setLook={setLook}
            target={target}
            setTarget={setTarget}
          />
          <Usage icon={iconOf(name) as Icon} look={look} target={target} setTarget={setTarget} />
        </main>
        <Footer />
      </div>
    </StandaruiNavProvider>
  );
}
