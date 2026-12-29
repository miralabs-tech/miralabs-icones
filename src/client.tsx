import "./mira.css";
import "./site.css";
import { hydrateRoot } from "react-dom/client";
import { Site } from "./site";

hydrateRoot(document.getElementById("site") as HTMLElement, <Site />);
