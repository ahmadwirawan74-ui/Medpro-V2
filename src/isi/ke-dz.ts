import { diseaseById } from "../med-dis"; import { ISI_DZ } from "./data"; import { terapkan } from "./terap";
terapkan(ISI_DZ, "dz", (id) => diseaseById(id));
