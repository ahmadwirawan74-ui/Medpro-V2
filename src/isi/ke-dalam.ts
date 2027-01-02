import { DEEP } from "../dz51/index"; import { ISI_DZ } from "./data"; import { UMUM } from "./data-umum"; import { terapkan } from "./terap";
terapkan(ISI_DZ, "dalam", (id) => (DEEP as Record<string, object | undefined>)[id]);
terapkan(UMUM, "dalam", (id) => (DEEP as Record<string, object | undefined>)[id]);
