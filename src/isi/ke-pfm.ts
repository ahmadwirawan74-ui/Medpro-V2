import { PFM } from "../med-pf-skdi"; import { ISI_PF } from "./data-pf"; import { terapkan } from "./terap"; import { PF_DEEP } from "../pf51/index";
terapkan(ISI_PF, "pfm", (id) => PFM.find((x) => x.id === id));
terapkan(ISI_PF, "pfd", (id) => (PF_DEEP as Record<string, object | undefined>)[id]);
