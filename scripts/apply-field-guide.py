#!/usr/bin/env python3
"""
Add curated natural-history / field-guide metadata (fang type, habitat,
activity, max length, look-alikes, bedside findings, IUCN note) from the
user-provided Snakes of India reference workbook to matching Indian snake
JSON profiles, and add the verified 2026 oligoclonal nanobody antivenom
reference (PMID:42715346) to Naja naja and Ophiophagus hannah.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SNAKES_DIR = ROOT / "data" / "species" / "snakes"

FIELD_GUIDE = {
    "naja-naja.json": {
        "fieldGuide": {
            "authority": "(Linnaeus, 1758)",
            "fangType": "Proteroglyph (fixed front fangs)",
            "medicalTier": "Tier 1 — Big Four (India)",
            "habitat": "Farmland, scrub, forest edge, villages, rodent burrows, termite mounds",
            "activity": "Crepuscular / nocturnal",
            "maxLength": "1.5–2.2 m",
            "lookAlikes": ["Indian rat snake (Ptyas mucosa, no hood)", "Other Naja spp."],
            "iucnStatus": "LC (verify)",
        },
        "bedsideFindings": "Clotting usually normal (20WBCT); neurological signs and local necrosis prominent.",
        "addPaper": {"label": "S8", "refId": "pmid_42715346"},
        "addTherapeutic": {
            "name": "Oligoclonal nanobody recombinant antivenom",
            "sourceToxin": "3FTx / neurotoxic & cytotoxic fractions",
            "status": "preclinical",
            "indication": "Five-nanobody cocktail protecting mice against Indian cobra and king cobra venoms (Sci Transl Med 2026)",
            "refIds": ["pmid_42715346"],
        },
    },
    "n-kaouthia.json": {
        "fieldGuide": {
            "authority": "Lesson, 1831",
            "fangType": "Proteroglyph (fixed front fangs)",
            "medicalTier": "Tier 2 — other medically important (India)",
            "habitat": "Wetlands, paddy fields, forest edge, villages",
            "activity": "Nocturnal / crepuscular",
            "maxLength": "1.5–2.0 m",
            "lookAlikes": ["Naja naja (spectacled vs monocled hood mark)", "Rat snakes"],
            "iucnStatus": "LC (verify)",
        },
        "bedsideFindings": "Neurological signs alongside prominent local swelling and necrosis.",
    },
    "o-hannah.json": {
        "fieldGuide": {
            "authority": "(Cantor, 1836)",
            "fangType": "Proteroglyph (fixed front fangs)",
            "medicalTier": "Tier 2 — other medically important (India)",
            "habitat": "Dense evergreen and moist forest, bamboo, forest-edge plantations",
            "activity": "Diurnal",
            "maxLength": "3–4 m (up to 5.5 m)",
            "lookAlikes": ["Large rat snakes (Ptyas mucosa)", "Naja naja"],
            "iucnStatus": "VU (verify)",
        },
        "bedsideFindings": "Rapid neurological deterioration and respiratory failure; large venom yield.",
        "addPaper": {"label": "S5", "refId": "pmid_42715346"},
        "addTherapeutic": {
            "name": "Oligoclonal nanobody recombinant antivenom",
            "sourceToxin": "Ophiophagus neurotoxic fractions",
            "status": "preclinical",
            "indication": "Five-nanobody cocktail protecting mice against Indian cobra and king cobra venoms (Sci Transl Med 2026)",
            "refIds": ["pmid_42715346"],
        },
    },
    "b-caeruleus.json": {
        "fieldGuide": {
            "authority": "(Schneider, 1801)",
            "fangType": "Proteroglyph (fixed front fangs)",
            "medicalTier": "Tier 1 — Big Four (India)",
            "habitat": "Villages, farmland, near water and rodent burrows, inside houses",
            "activity": "Nocturnal",
            "maxLength": "0.9–1.5 m",
            "lookAlikes": ["Wolf snakes (Lycodon aulicus / Lycodon spp.)", "Banded krait"],
            "iucnStatus": "LC (verify)",
        },
        "bedsideFindings": "Little or no local sign; clotting normal; watch for early abdominal pain and ptosis.",
    },
    "d-russelii.json": {
        "fieldGuide": {
            "authority": "(Shaw & Nodder, 1797)",
            "fangType": "Solenoglyph (hinged front fangs)",
            "medicalTier": "Tier 1 — Big Four (India)",
            "habitat": "Farmland, grassland, scrub, rodent-rich agricultural land",
            "activity": "Nocturnal / crepuscular",
            "maxLength": "1.0–1.5 m",
            "lookAlikes": ["Other large vipers", "Juvenile rat snakes / sand boas"],
            "iucnStatus": "LC (verify)",
        },
        "bedsideFindings": "Non-clotting blood (20WBCT), raised PT/INR, thrombocytopenia, raised creatinine.",
        "addPapers": [
            {"label": "S6", "refId": "pmid_32633232"},
            {"label": "S7", "refId": "pmid_32564899"},
            {"label": "S8", "refId": "pmid_36437303"},
        ],
    },
    "e-carinatus.json": {
        "fieldGuide": {
            "authority": "(Schneider, 1801)",
            "fangType": "Solenoglyph (hinged front fangs)",
            "medicalTier": "Tier 1 — Big Four (India)",
            "habitat": "Dry scrub, rocky and sandy areas, arid farmland, coastal dunes",
            "activity": "Nocturnal",
            "maxLength": "0.3–0.6 m (E. c. sochureki up to 0.8 m)",
            "lookAlikes": ["Sand boas (Eryx / Gongylophis spp.) juveniles", "Small vipers"],
            "iucnStatus": "LC (verify)",
        },
        "bedsideFindings": "Non-clotting blood (20WBCT), spontaneous bleeding, raised PT/INR.",
    },
    "h-schistosus.json": {
        "fieldGuide": {
            "authority": "Daudin, 1803",
            "fangType": "Proteroglyph (fixed front fangs)",
            "medicalTier": "Tier 2 — other medically important (India)",
            "habitat": "Shallow coastal seas, estuaries, fishing nets (syn. Enhydrina schistosa)",
            "activity": "Nocturnal / diurnal",
            "maxLength": "1.2–1.5 m",
            "lookAlikes": ["Other sea snakes (Hydrophis spp.)", "Eels"],
            "iucnStatus": "LC (verify)",
        },
        "bedsideFindings": "Raised CK, myoglobinuria (dark urine), hyperkalemia (K+).",
    },
    "h-hypnale.json": {
        "fieldGuide": {
            "authority": "(Merrem, 1820)",
            "fangType": "Solenoglyph (hinged front fangs)",
            "medicalTier": "Tier 2 — other medically important (India)",
            "habitat": "Wet forest, plantations (rubber, coffee, tea), gardens",
            "activity": "Nocturnal",
            "maxLength": "0.3–0.5 m",
            "lookAlikes": ["Other small vipers and Western Ghats pit vipers"],
            "iucnStatus": "Verify",
        },
        "bedsideFindings": "Non-clotting blood in some patients, raised serum creatinine, thrombotic microangiopathy.",
    },
}


def main() -> int:
    for fname, patch in FIELD_GUIDE.items():
        p = SNAKES_DIR / fname
        if not p.exists():
            print(f"MISSING {p}")
            continue
        data = json.loads(p.read_text(encoding="utf-8"))
        data["fieldGuide"] = patch["fieldGuide"]
        if "bedsideFindings" in patch and "clinical" in data:
            data["clinical"]["bedsideFindings"] = patch["bedsideFindings"]
        if "addPaper" in patch:
            ap = patch["addPaper"]
            if not any(r["refId"] == ap["refId"] for r in data.get("paperRefs", [])):
                data["paperRefs"].append(ap)
        for ap in patch.get("addPapers", []):
            if not any(r["refId"] == ap["refId"] for r in data.get("paperRefs", [])):
                data["paperRefs"].append(ap)
        if "addTherapeutic" in patch:
            at = patch["addTherapeutic"]
            txs = data.get("therapeutics", [])
            if not any(t["name"] == at["name"] for t in txs):
                txs.append(at)
                data["therapeutics"] = txs
        data["lastUpdated"] = "2026-12-21"
        p.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Updated {fname}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
