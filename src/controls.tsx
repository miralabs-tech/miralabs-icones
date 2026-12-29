/** The controls of the site: standarui parts, in the order and with the texts the Mira sheet expects. */
import { ButtonDoneLabel, ButtonLabel, ButtonLoadingIndicator, ButtonRoot } from "@/standarui/react/components/button";
import { DoneMark } from "@/standarui/react/components/button/composed-parts";
import { CheckMark } from "@/standarui/react/components/check-mark";
import { CheckboxControl, CheckboxHiddenInput, CheckboxIndicator, CheckboxLabel, CheckboxRoot } from "@/standarui/react/components/checkbox";
import { CheckboxGroupRoot } from "@/standarui/react/components/checkbox-group";
import { RadioGroupIndicator, RadioGroupItem, RadioGroupItemHiddenInput, RadioGroupItemText, RadioGroupRoot } from "@/standarui/react/components/radio-group";
import { SwitchControl, SwitchHiddenInput, SwitchLabel, SwitchRoot, SwitchThumb } from "@/standarui/react/components/switch";
import type { SymbolData } from "@miralabs-tech/icones";
import { Symbol } from "@miralabs-tech/icones/adapters/react/Symbol.tsx";
import warning from "@miralabs-tech/icones/esm/exclamationmark.triangle.js";
import { type CSSProperties, Fragment, type ReactNode, useState } from "react";

/** An icon of the interface itself: it keeps its look whatever the visitor chooses for the set. */
export const Icon = ({ of }: { readonly of: SymbolData }) => <Symbol symbol={of} weight="semibold" size="20px" />;

/** An icon of the set, in the look of the moment. */
export const Use = ({ name }: { readonly name: string }) => (
  <svg className="use" aria-hidden="true">
    <use href={`#i-${name}`} />
  </svg>
);

/** square.and.arrow.up breaks after its dots. */
export const Name = ({ of }: { readonly of: string }) => (
  <span className="sf">
    {of.split(".").map((part, i) => (
      <Fragment key={`${i} ${part}`}>
        {i ? (
          <>
            .<wbr />
          </>
        ) : null}
        {part}
      </Fragment>
    ))}
  </span>
);

interface ToggleProps {
  readonly label: string;
  readonly on: boolean;
  readonly onChange: (on: boolean) => void;
}

export const Toggle = ({ label, on, onChange }: ToggleProps) => (
  <SwitchRoot checked={on} onCheckedChange={(d) => onChange(d.checked)}>
    <SwitchHiddenInput />
    <SwitchControl>
      <SwitchThumb />
    </SwitchControl>
    <SwitchLabel>{label}</SwitchLabel>
  </SwitchRoot>
);

export interface Choice<V extends string> {
  readonly value: V;
  readonly content: ReactNode;
  readonly style?: CSSProperties;
}

interface GroupProps<V extends string, Value> {
  readonly className: string;
  readonly label: string;
  readonly value: Value;
  readonly onChange: (value: Value) => void;
  readonly options: readonly Choice<V>[];
}

export const Checks = <V extends string>({ className, label, value, onChange, options }: GroupProps<V, readonly V[]>) => (
  <CheckboxGroupRoot className={className} aria-label={label} value={value} onValueChange={(d) => onChange(d.value as readonly V[])}>
    {options.map((o) => (
      <CheckboxRoot key={o.value} value={o.value} style={o.style}>
        <CheckboxHiddenInput />
        <CheckboxControl>
          <CheckboxIndicator>{value.includes(o.value) ? <CheckMark drawn /> : null}</CheckboxIndicator>
        </CheckboxControl>
        <CheckboxLabel>{o.content}</CheckboxLabel>
      </CheckboxRoot>
    ))}
  </CheckboxGroupRoot>
);

export const Item = ({ value, style, children }: { readonly value: string; readonly style?: CSSProperties | undefined; readonly children: ReactNode }) => (
  <RadioGroupItem value={value} style={style}>
    <RadioGroupItemHiddenInput />
    <RadioGroupItemText>{children}</RadioGroupItemText>
  </RadioGroupItem>
);

interface PickProps<V extends string> {
  readonly className: string;
  readonly label: string;
  readonly name?: string;
  readonly "data-snav"?: "container";
  readonly value: V | null;
  readonly onChange: (value: V) => void;
  readonly children: ReactNode;
}

export const Pick = <V extends string>({ label, value, onChange, children, ...root }: PickProps<V>) => (
  <RadioGroupRoot {...root} aria-label={label} value={value} onValueChange={(d) => d.value !== null && onChange(d.value as V)}>
    {children}
  </RadioGroupRoot>
);

interface ChoicesProps<V extends string> extends GroupProps<V, V> {
  /** The shard of the logo slides to the chosen line. */
  readonly shard?: boolean;
}

export const Choices = <V extends string>({ options, shard, ...pick }: ChoicesProps<V>) => (
  <Pick data-snav="container" {...pick}>
    {shard ? <RadioGroupIndicator data-mira="shard" /> : null}
    {options.map((o) => (
      <Item key={o.value} value={o.value} style={o.style}>
        {o.content}
      </Item>
    ))}
  </Pick>
);

interface CopyProps {
  readonly idle: string;
  readonly done: string;
  readonly text: () => string;
}

/** A button that says how its action ends. Its texts share one cell, so it never changes width. */
export function Copy({ idle, done, text }: CopyProps) {
  const [fault, setFault] = useState(false);
  const action = async () => {
    setFault(false);
    try {
      await navigator.clipboard.writeText(text());
    } catch (cause) {
      setFault(true);
      throw cause;
    }
  };
  return (
    <div className="action">
      <ButtonRoot variant="gray" action={action} loadingText="Copie" doneText={done} doneDuration={2400}>
        <ButtonLabel>{idle}</ButtonLabel>
        <span className="busy" aria-hidden="true">
          <ButtonLoadingIndicator />
          Copie
        </span>
        <ButtonDoneLabel>
          <DoneMark />
          {done}
        </ButtonDoneLabel>
      </ButtonRoot>
      {fault ? (
        <span role="alert" data-part="field:error-text">
          <Icon of={warning} />
          Le navigateur refuse la copie.
        </span>
      ) : null}
    </div>
  );
}
