import { diseaseById } from "../med-dis"; import { ISI_DZ } from "./data"; import { UMUM } from "./data-umum"; import { terapkan } from "./terap";
terapkan(ISI_DZ, "dz", (id) => diseaseById(id));
terapkan(UMUM, "dz", (id) => diseaseById(id));
