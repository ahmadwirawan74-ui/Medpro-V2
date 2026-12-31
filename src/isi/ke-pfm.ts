import { PFM } from "../med-pf-skdi"; import { ISI_PF } from "./data-pf"; import { terapkan } from "./terap";
terapkan(ISI_PF, "pfm", (id) => PFM.find((x) => x.id === id));
