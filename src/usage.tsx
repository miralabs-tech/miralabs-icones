import { Choices, Copy } from "./controls";
import { codeFor, describe, type Icon, type Look, TARGETS, type Target } from "./icons";

const INSTALL = "bun add @miralabs-tech/icones";

interface UsageProps {
  readonly icon: Icon;
  readonly look: Look;
  readonly target: Target;
  readonly setTarget: (target: Target) => void;
}

export function Usage({ icon, look, target, setTarget }: UsageProps) {
  const code = codeFor(target, icon, look);
  return (
    <section id="utiliser" data-theme="tech-nuit">
      <div className="wrap block">
        <div className="head">
          <h2 className="mira-title-1">Du SVG au C, le même dessin</h2>
          <p className="mira-lead lead">Le code suit l’icône choisie plus haut, avec sa graisse et sa forme.</p>
        </div>
        <div className="build">
          <Choices
            className="rules"
            label="Code montré"
            shard
            value={target}
            onChange={setTarget}
            options={TARGETS.map((t) => ({
              value: t.id,
              content: (
                <>
                  <strong>{t.label}</strong>
                  <span>{t.text}</span>
                </>
              ),
            }))}
          />
          <div data-mira="arch" className="code">
            <p>
              {icon.name} <span>{describe(look)}</span>
            </p>
            <pre key={target} tabIndex={0} aria-label="Code à copier" data-mira="cut again">
              {code}
            </pre>
            <Copy idle="Copier le code" done="Code copié" text={() => code} />
          </div>
        </div>
        <div className="install">
          <p>Le paquet s’installe en une commande.</p>
          <code>{INSTALL}</code>
          <Copy idle="Copier la commande" done="Commande copiée" text={() => INSTALL} />
        </div>
      </div>
    </section>
  );
}
