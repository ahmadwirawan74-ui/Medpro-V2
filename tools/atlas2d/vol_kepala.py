from vol import *
from scipy import ndimage as nd
import zlib
K = (-.090, 1.440, -.120, .090, 1.752, .122); d = .002
G = r"(gyrus|gyri|Precuneus|Cuneus|Occipital pole|Insula|sulc|Sulc|Lat_Fis|lobule|Temporal pole|Frontal pole|Planum|Transverse temporal|Pole)"
A = [
 (2, F([o for o in O if o["sys"] == "4" and not re.search(r"fascia|Fascia|aponeur|tendon|ligament|raphe|Epicranial", o["base"])])), (4, F(BY("1", r"[Cc]artilage"))),
 (50, F(BY("1", r"^(Vertebra C|Atlas|Axis)"))), (51, F(BY("1", r"^Vertebra T"))), (56, F(BY("1", r"^Clavicle"))),
 (80, F([o for o in BY("1", r"(Frontal|Parietal|Occipital|Temporal|Sphenoid|Ethmoid|Nasal|Lacrimal|Zygomatic|Palatine|Vomer|Inferior nasal concha) ?(bone)?$") if "cells" not in o["base"] and "Sinus" not in o["base"]])), (81, F(BY("1", r"^Maxilla"))), (82, F(BY("1", r"^Mandible"))), (83, F(BY("1", r"(incisor|canine|molar)"))), (84, F(BY("1", r"^Hyoid"))),
 (72, F(BY("1", r"(Sinus of|cells of ethmoid)"))),
 (101, F([o for o in BY("7", G) if not re.search(r"cerebell|semilunar|quadrangular|Biventral|Gracile lobule|Central lobule|Simple lobule|spinal", o["base"])])),
 (103, F(BY("7", r"(semilunar lobule|quadrangular lobule|Biventral lobule|Gracile lobule|Central lobule|Simple lobule|Culmen|Declive|Folium|Tuber|Pyramis|Uvula of vermis|Nodule|Lingula of cereb|Flocculus|Tonsil of cereb|Cerebell|Dentate)"))),
 (104, F(BY("7", r"^Corpus callosum"))), (105, F(BY("7", r"^(Thalamus|.*thalam.* nucle|Pulvinar)"))), (106, F(BY("7", r"^Caudate"))), (107, F(BY("7", r"^(Lentiform|Putamen|Globus pallidus)"))), (108, F(BY("7", r"^Hippocampus"))), (109, F(BY("7", r"^Midbrain|^Base of peduncle"))), (110, F(BY("7", r"^Pons"))), (111, F(BY("7", r"^Medulla oblongata"))), (112, F(BY("7", r"^(Lateral ventricle|Third ventricle|Fourth ventricle|Aqueduct)"))), (113, F(BY("7", r"^Hypothalamus|^Mamillary"))), (42, F(BY("7", r"(tract|fasciculus|horn of spinal)"))),
 (114, F(BY("7", r"^(Sclera|Posterior segment of eyeball|Anterior segment of eyeball)"))), (115, F(BY("7", r"^Lens"))), (116, F(BY("7", r"^Optic (nerve|chiasm|tract)"))),
 (117, F(BY("8", r"^Tongue"))), (118, F(BY("8", r"^Parotid gland"))), (119, F(BY("8", r"^Submandibular gland"))), (7, F(BY("8", r"^Trachea"))), (40, F(BY("8", r"^Oesophagus"))), (41, F(BY("8", r"^Thyroid"))), (72, F(BY("8", r"^(Nasopharynx|Oropharynx|Laryngopharynx)"))), (120, F(BY("8", r"hypophysis"))),
 (11, F(BY("5", r"^(Internal carotid|Common carotid|External carotid|Vertebral artery|Basilar artery|Middle cerebral artery|Anterior cerebral artery|Posterior cerebral)"))), (13, F(BY("5", r"^(Internal jugular|Superior sagittal sinus|Transverse sinus|Sigmoid sinus|Straight sinus|Confluence)"))),
]
if __name__ == "__main__":
    V, H = voks(K, d, A); print(V.shape, {k: H.get(k) for k in sorted(H)}); [print("kosong", l) for l, S in A if not S]
    np.save("kepala0.npy", V)
