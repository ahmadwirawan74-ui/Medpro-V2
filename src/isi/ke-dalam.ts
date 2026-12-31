import { DEEP } from "../dz51/index"; import { ISI_DZ } from "./data"; import { terapkan } from "./terap";
terapkan(ISI_DZ, "dalam", (id) => (DEEP as Record<string, object | undefined>)[id]);
