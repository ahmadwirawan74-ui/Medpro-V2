/** MedPro 5.1 — daftar berkas materi pemeriksaan fisik lengkap (dibuat ulang otomatis dari berkas batch). */
import type { PfDeep } from "./types";
import { P_ABD } from "./abdomen";
import { P_ANAK } from "./anak";
import { P_FOR } from "./forensik";
import { P_KARDIO } from "./kardio";
import { P_KULIT } from "./kulit";
import { P_MATA } from "./mata";
import { P_MUSK } from "./muskulo";
import { P_REPRO } from "./repro";
import { P_RESP } from "./respirasi";
import { P_SARAF_A } from "./saraf-a";
import { P_SARAF_B } from "./saraf-b";
import { P_THT } from "./tht";
import { P_UMUM } from "./umum";

export const PF_PARTS: Record<string, PfDeep>[] = [P_ABD, P_ANAK, P_FOR, P_KARDIO, P_KULIT, P_MATA, P_MUSK, P_REPRO, P_RESP, P_SARAF_A, P_SARAF_B, P_THT, P_UMUM];
