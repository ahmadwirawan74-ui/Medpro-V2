import { DRUGS } from "../med-data"; import { ISI_OBAT } from "./data-obat"; import { terapkan } from "./terap";
const M = new Map(DRUGS.map((d) => [d.id, d])); terapkan(ISI_OBAT, "obat", (id) => M.get(id));
