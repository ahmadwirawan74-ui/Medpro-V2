import { PLUS } from "../dz-plus-all"; import { ISI_DZ } from "./data"; import { terapkan } from "./terap";
terapkan(ISI_DZ, "plus", (id) => (PLUS as Record<string, object | undefined>)[id]);
