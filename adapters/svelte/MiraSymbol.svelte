<script lang="ts">
  // @miralabs/ui-svelte — <MiraSymbol/> : renderer commun, sortie {@html}.
  import { symbolToString } from "@miralabs-tech/icones/render";
  import type { SymbolData, SymbolOptions } from "@miralabs-tech/icones";

  type Props = { symbol: SymbolData; mirror?: boolean } & Pick<SymbolOptions, "weight" | "shape" | "tone" | "size" | "label">;

  let { symbol, weight = "regular", shape = "outline", tone = "mono", size = "md", label, mirror }: Props = $props();
  const uid = $props.id();

  const html = $derived(symbolToString(symbol, {
    weight, shape, tone, size, label, id: `mira-${uid}`,
    mirror: mirror ?? (!!symbol.rtl && typeof document !== "undefined" && document.dir === "rtl"),
  }));
</script>

<span style="display:inline-grid;place-items:center">{@html html}</span>
