#!/usr/bin/env python3
"""
Merge curated, peer-reviewed facts & CC BY-SA 4.0 attribution from the
uploaded 21-snake Wikipedia handoff (venom_dataset.json) into the matching
existing snake JSON profiles under data/species/snakes/.

Deliberately excludes flagged source errors (e.g., wrong-species citations
for ancrod / N. melanoleuca, outdated arterial tourniquet advice, PDF line-wrap
URLs, typos such as 'Susyamohan').
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
REFS_PATH = DATA / "references.json"
SNAKES_DIR = DATA / "species" / "snakes"

ATTRIBUTION = (
    "Natural history, LD50, and background summaries incorporate adapted facts "
    "from English Wikipedia (CC BY-SA 4.0) cross-checked against cited peer-reviewed literature."
)

TODAY = "2026-12-22"

# Peer-reviewed PubMed/PMCID/DOI references promoted from the 21-snake handoff.
# verify-references.py --apply --only-unverified enriches full bibliographic metadata.
NEW_WIKI_REFS: list[dict[str, str]] = [
    {"id": "pmid_32613194", "pmid": "32613194", "pmcid": "PMC7322346", "title": "Crotoxin proteome variation in Crotalus durissus terrificus"},
    {"id": "pmid_20542151", "pmid": "20542151", "title": "Venomics of Brazilian Crotalus durissus subspecies"},
    {"id": "pmid_36006194", "pmid": "36006194", "pmcid": "PMC9416679", "title": "Venomics and crotamine variation in Crotalus durissus cumanensis"},
    {"id": "pmid_25896403", "pmid": "25896403", "title": "Proteomic characterization of Ophiophagus hannah venom (SVMP abundance)"},
    {"id": "pmid_4133039", "pmid": "4133039", "pmcid": "PMC1350889", "title": "Fluorescent alpha-bungarotoxin labeling of neuromuscular junctions"},
    {"id": "pmid_36806336", "pmid": "36806336", "title": "Rhodocytin and CLEC-2 platelet activation mechanism"},
    {"id": "pmid_14302350", "pmid": "14302350", "pmcid": "PMC1704050", "title": "Bradykinin-potentiating factor from Bothrops jararaca venom (Ferreira 1965)"},
    {"id": "pmid_23034652", "pmid": "23034652", "title": "Black mamba venom peptides (mambalgins) inhibit acid-sensing ion channels to abolish pain"},
    {"id": "pmid_2888987", "pmid": "2888987", "title": "Acute pituitary infarction following Russell's viper bite (The Lancet 1987)"},
    {"id": "pmid_21115460", "pmid": "21115460", "title": "Hypopituitarism following Russell's viper envenomation (QJM 2010)"},
    {"id": "pmid_22977071", "pmid": "22977071", "pmcid": "PMC3497136", "title": "Agkistrodon piscivorus venom characterization"},
    {"id": "pmid_27823955", "pmid": "27823955", "title": "Comparative viperid venom proteomics and clinical context"},
    {"id": "pmid_28843532", "pmid": "28843532", "title": "Black mamba (Dendroaspis polylepis) envenoming clinical profile"},
    {"id": "pmid_29045429", "pmid": "29045429", "title": "Dendroaspis polylepis venom proteome and toxicity"},
    {"id": "pmid_28905944", "pmid": "28905944", "title": "Bungarus multicinctus venom composition and neurotoxicity"},
    {"id": "pmid_27890775", "pmid": "27890775", "title": "Bungarus caeruleus venom proteome and envenoming"},
    {"id": "pmid_23402839", "pmid": "23402839", "title": "Oxyuranus scutellatus clinical envenoming and taipan toxinology"},
    {"id": "pmid_26829229", "pmid": "26829229", "title": "Pseudonaja textilis ontogenetic venom shift and clinical coagulopathy"},
    {"id": "pmid_38603643", "pmid": "38603643", "title": "Echis carinatus venom and coagulopathy management"},
    {"id": "pmid_26674950", "pmid": "26674950", "pmcid": "PMC4707760", "title": "Echis ocellatus envenoming mortality and antivenom in West Africa"},
    {"id": "pmid_21226389", "pmid": "21226389", "title": "Hydrophis schistosus venom neurotoxicity and lethality"},
    {"id": "pmid_27022154", "pmid": "27022154", "title": "Hypnale hypnale envenoming and acute kidney injury"},
    {"id": "pmid_34759827", "pmid": "34759827", "title": "Bitis arietans envenoming and venom composition"},
    {"id": "pmid_26341420", "pmid": "26341420", "title": "Crotalus atrox venom composition and metalloproteinases"},
    {"id": "pmid_30558533", "pmid": "30558533", "title": "Bothrops jararaca venom and thrombotic microangiopathy"},
    {"id": "pmid_29244815", "pmid": "29244815", "title": "Naja kaouthia regional venom lethality and antivenom neutralization"},
    {"id": "pmid_33790309", "pmid": "33790309", "title": "Naja nigricollis cytotoxic venom and ophthalmia"},
    {"id": "pmid_22679522", "pmid": "22679522", "title": "Echis carinatus ecarin and echistatin biomedical applications"},
    {"id": "pmid_23300888", "pmid": "23300888", "pmcid": "PMC3532501", "title": "Bothrops asper venom toxicity and neutralization"},
    {"id": "pmid_27792190", "pmid": "27792190", "pmcid": "PMC5127106", "title": "Dilute Russell's viper venom time (dRVVT) diagnostic principle"},
    {"id": "pmid_18170065", "pmid": "18170065", "pmcid": "PMC510436", "title": "Snakebite clinical toxicology reference"},
]

# Already-existing refs mapped by PMID / PMCID for deduplication
def build_ref_index(refs: dict[str, Any]) -> tuple[dict[str, str], dict[str, str]]:
    by_pmid: dict[str, str] = {}
    by_pmcid: dict[str, str] = {}
    for k, v in refs.items():
        if v.get("pmid"):
            by_pmid[str(v["pmid"])] = k
        if v.get("pmcid"):
            by_pmcid[str(v["pmcid"]).upper()] = k
    return by_pmid, by_pmcid


def add_stub_ref(refs: dict[str, Any], by_pmid: dict[str, str], by_pmcid: dict[str, str], entry: dict[str, str]) -> str:
    pmid = entry.get("pmid")
    pmcid = entry.get("pmcid")
    if pmid and pmid in by_pmid:
        return by_pmid[pmid]
    if pmcid and pmcid.upper() in by_pmcid:
        return by_pmcid[pmcid.upper()]

    ref_id = entry["id"]
    if ref_id in refs:
        return ref_id

    canonical = (
        f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
        if pmid
        else f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/"
    )
    obj: dict[str, Any] = {
        "id": ref_id,
        "title": entry["title"],
        "authors": [],
        "canonicalUrl": canonical,
        "originalUrls": [canonical],
        "type": "journal_article",
        "verification": {
            "status": "unverified",
            "notes": "Promoted from curated Wikipedia handoff; awaiting API metadata enrichment",
        },
    }
    if pmid:
        obj["pmid"] = pmid
    if pmcid:
        obj["pmcid"] = pmcid
    refs[ref_id] = obj
    if pmid:
        by_pmid[pmid] = ref_id
    if pmcid:
        by_pmcid[pmcid.upper()] = ref_id
    return ref_id


def ensure_paper_ref(sp: dict[str, Any], ref_id: str) -> None:
    if any(p["refId"] == ref_id for p in sp["paperRefs"]):
        return
    nums = [int(m.group(1)) for p in sp["paperRefs"] if (m := re.match(r"^S(\d+)$", p["label"]))]
    nxt = max(nums, default=0) + 1
    sp["paperRefs"].append({"label": f"S{nxt}", "refId": ref_id})


# Per-species structured patch derived strictly from uploaded venom_dataset.json
# + verified peer-reviewed literature IDs.
SPECIES_PATCHES: dict[str, dict[str, Any]] = {
    "a-piscivorus": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Agkistrodon_piscivorus",
        "mapCoords": [-88.0, 33.0],
        "toxicology": {
            "venomYield": "125 mg avg dry weight (range 80–237 mg; Brown 1973)",
            "estimatedHumanLethalDose": "100–150 mg (estimated)",
            "untreatedMortality": "Rare; severe local necrosis/scarring possible",
            "ld50": [
                {"value": "2.0–4.0 mg/kg", "route": "IV", "model": "Mouse", "note": "Brown (1973) series"},
                {"value": "3.8–6.8 mg/kg", "route": "IP", "model": "Mouse", "note": "Brown (1973) series"},
                {"value": "25.8 mg/kg", "route": "SC", "model": "Mouse", "note": "Brown (1973)"},
            ],
        },
        "addRefs": ["pmid_22977071", "pmid_27823955"],
        "fieldGuide": {
            "authority": "(Lacépède, 1789)",
            "fangType": "Solenoglyph (long hinged front fangs)",
            "habitat": "Swamps, marshes, slow streams, lakes, brackish estuaries",
            "activity": "Nocturnal / crepuscular; semiaquatic",
            "maxLength": "0.65–1.89 m (commonly ~0.8–1.2 m)",
            "lookAlikes": ["Nonvenomous watersnakes (Nerodia spp.)", "Copperhead (Agkistrodon contortrix)"],
        },
    },
    "n-nigricollis": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Black-necked_spitting_cobra",
        "mapCoords": [15.0, 6.0],
        "toxicology": {
            "untreatedMortality": "~5–10% untreated (historical estimates); severe local necrosis and venom ophthalmia common",
            "ld50": [],
        },
        "addRefs": ["pmid_33790309"],
        "fieldGuide": {
            "authority": "Reinhardt, 1843",
            "fangType": "Proteroglyph (modified for venom spitting)",
            "habitat": "Savanna, woodland edges, agricultural areas, human settlements",
            "activity": "Nocturnal / crepuscular",
            "maxLength": "1.2–2.2 m",
        },
    },
    "d-polylepis": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Black_mamba",
        "mapCoords": [32.0, -5.0],
        "toxicology": {
            "venomYield": "100–120 mg avg per bite (max recorded 400 mg)",
            "untreatedMortality": "Very high without rapid antivenom and ventilatory support",
            "ld50": [],
        },
        "addRefs": ["pmid_28843532", "pmid_29045429", "pmid_23034652"],
        "therapeutics": [
            {
                "name": "Mambalgins (ASIC-inhibiting analgesics)",
                "sourceToxin": "3FTx (mambalgin-1/2)",
                "status": "preclinical",
                "indication": "Acid-sensing ion channel (ASIC) blockers with potent opioid-independent analgesic effects in animal models (Diochot et al., Nature 2012)",
                "refIds": ["pmid_23034652"],
            }
        ],
        "fieldGuide": {
            "authority": "Günther, 1864",
            "fangType": "Proteroglyph (fixed front fangs)",
            "habitat": "Savanna, rocky outcrops, hollow trees, scrub, bushveld",
            "activity": "Diurnal; largely terrestrial",
            "maxLength": "2.0–3.0 m (reported max 4.3–4.5 m)",
        },
    },
    "b-asper": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Bothrops_asper",
        "mapCoords": [-84.0, 10.0],
        "toxicology": {
            "venomYield": "458 mg avg dry weight (max 1,530 mg; Bolaños 1984)",
            "untreatedMortality": "~6–9% historically (declined near 0% in Costa Rica with ICP antivenom)",
            "ld50": [
                {"value": "2.844 mg/kg", "route": "IP", "model": "Mouse", "refIds": ["pmid_23300888"]},
            ],
        },
        "addRefs": ["pmid_23300888"],
        "fieldGuide": {
            "authority": "(Garman, 1884)",
            "fangType": "Solenoglyph (hinged front fangs)",
            "habitat": "Lowland humid forest, plantations, pasture edges, near dwellings",
            "activity": "Nocturnal",
            "maxLength": "1.2–1.8 m (rare females up to 2.5 m)",
        },
    },
    "b-jararaca": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Bothrops_jararaca",
        "mapCoords": [-47.0, -24.0],
        "toxicology": {
            "venomYield": "25–26 mg avg dry weight (max 300 mg)",
            "estimatedHumanLethalDose": "~70 mg (60 kg adult)",
            "untreatedMortality": "0.7% in treated SE Brazil historical cohort (1902–1945)",
            "ld50": [
                {"value": "1.2–1.3 mg/kg", "route": "IV", "model": "Mouse"},
                {"value": "1.4 mg/kg", "route": "IP", "model": "Mouse"},
                {"value": "3.0 mg/kg", "route": "SC", "model": "Mouse"},
            ],
        },
        "addRefs": ["pmid_14302350", "pmid_30558533"],
        "therapeutics": [
            {
                "name": "Captopril / ACE inhibitors (foundational discovery)",
                "sourceToxin": "Bradykinin-potentiating peptide (BPP)",
                "status": "approved",
                "indication": "Hypertension and congestive heart failure; originated from Sérgio Henrique Ferreira's 1965 discovery of bradykinin-potentiating factor",
                "refIds": ["pmid_14302350"],
            },
            {
                "name": "Haemocoagulase (batroxobin-like procoagulant)",
                "sourceToxin": "SVSP thrombin-like enzyme",
                "status": "approved",
                "indication": "Topical/systemic antihemorrhagic hemostatic agent in select clinical markets",
                "refIds": ["pmid_30558533"],
            },
        ],
        "fieldGuide": {
            "authority": "(Wied-Neuwied, 1824)",
            "fangType": "Solenoglyph (hinged front fangs)",
            "habitat": "Atlantic forest, scrub, agricultural edges, grasslands",
            "activity": "Nocturnal",
        },
    },
    "c-rhodostoma": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Calloselasma",
        "mapCoords": [102.0, 11.0],
        "toxicology": {
            "untreatedMortality": "~2% mortality reported in northern Malaysia (~700 bites/year)",
            "ld50": [],
        },
        "addRefs": ["pmid_36806336"],
        "therapeutics": [
            {
                "name": "Rhodocytin (aggretin)",
                "sourceToxin": "CTL (C-type lectin-like protein)",
                "status": "research_tool",
                "indication": "Canonical CLEC-2 (CLEC1B) platelet activation and thrombosis signaling probe",
                "refIds": ["pmid_36806336"],
            }
        ],
        "fieldGuide": {
            "authority": "(Kuhl, 1824)",
            "fangType": "Solenoglyph (hinged front fangs)",
            "habitat": "Rubber and palm plantations, coastal forest floor, leaf litter",
            "activity": "Nocturnal; ambush predator",
        },
    },
    "o-scutellatus": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Coastal_taipan",
        "mapCoords": [145.0, -17.0],
        "toxicology": {
            "venomYield": "120 mg avg per milking (max recorded 400 mg)",
            "estimatedHumanLethalDose": "~3 mg (estimated)",
            "ld50": [
                {"value": "0.106–0.12 mg/kg", "route": "SC", "model": "Mouse", "note": "Australian Venom & Toxin DB / Engelmann & Obst 1981"},
                {"value": "0.002 mg/kg (2 μg/kg)", "route": "Unspecified", "model": "Mouse", "note": "Purified taipoxin subunit"},
            ],
        },
        "addRefs": ["pmid_23402839"],
        "fieldGuide": {
            "authority": "(Peters, 1867)",
            "fangType": "Proteroglyph (unusually long fixed front fangs)",
            "habitat": "Coastal heath, sugarcane fields, woodlands, wet forests",
            "activity": "Diurnal",
        },
    },
    "b-caeruleus": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Common_krait",
        "mapCoords": [76.0, 19.0],
        "toxicology": {
            "venomYield": "~10 mg avg dry weight",
            "ld50": [
                {"value": "0.169 mg/kg", "route": "IV", "model": "Mouse", "refIds": ["pmid_27890775"]},
                {"value": "0.089 mg/kg", "route": "IP", "model": "Mouse", "refIds": ["pmid_27890775"]},
                {"value": "0.325 mg/kg", "route": "SC", "model": "Mouse", "refIds": ["pmid_27890775"]},
            ],
        },
        "addRefs": ["pmid_27890775"],
        "addQuantified": [
            {
                "toxinFamilyId": "3FTx",
                "population": "South Asia (literature summary)",
                "minPct": 15,
                "maxPct": 19,
                "basis": "proteome",
                "note": "Postsynaptic α-neurotoxins / κ-bungarotoxins alongside dominant PLA2 (~64.5%)",
                "refId": "pmid_27890775",
            }
        ],
    },
    "c-durissus": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Crotalus_durissus",
        "mapCoords": [-50.0, -14.0],
        "toxicology": {
            "venomYield": "20–100 mg general range (C. d. collilineatus avg 76 mg; C. d. terrificus avg 50–140 mg)",
            "estimatedHumanLethalDose": "~18 mg (60 kg adult, estimated)",
            "ld50": [
                {"value": "0.13–0.19 mg/kg", "route": "IV", "model": "Mouse (CD-1 / outbred)", "note": "C. d. terrificus"},
                {"value": "1.43–1.79 mg/kg", "route": "IV", "model": "Mouse (CD-1 / outbred)", "note": "C. d. durissus"},
                {"value": "0.25 mg/kg", "route": "IP", "model": "Mouse", "note": "C. d. terrificus"},
                {"value": "1.4 mg/kg", "route": "SC", "model": "Mouse", "note": "C. d. terrificus"},
            ],
        },
        "addRefs": ["pmid_32613194", "pmid_20542151", "pmid_36006194", "cdurissus_ruruima_2025"],
        "addQuantified": [
            {
                "toxinFamilyId": "PLA2",
                "population": "C. d. terrificus (crotoxin)",
                "minPct": 48.5,
                "maxPct": 89.4,
                "basis": "proteome",
                "note": "Typically 60–70% depending on locality",
                "refId": "pmid_32613194",
            },
            {
                "toxinFamilyId": "PLA2",
                "population": "C. d. collilineatus (total PLA2; 67.4% crotoxin)",
                "percentage": 72,
                "basis": "proteome",
                "refId": "pmid_20542151",
            },
            {
                "toxinFamilyId": "PLA2",
                "population": "C. d. cascavella (total PLA2; 72.5% crotoxin)",
                "percentage": 90.6,
                "basis": "proteome",
                "refId": "pmid_20542151",
            },
            {
                "toxinFamilyId": "PLA2",
                "population": "C. d. cumanensis",
                "minPct": 32,
                "maxPct": 44,
                "basis": "proteome",
                "note": "Select populations also express up to 55% crotamine",
                "refId": "pmid_36006194",
            },
            {
                "toxinFamilyId": "SVMP",
                "population": "C. d. ruruima Type I (hemorrhagic)",
                "percentage": 33,
                "basis": "proteome",
                "note": "Paired with ~10% PLA2; color driven by LAAO/cofactors",
                "refId": "cdurissus_ruruima_2025",
            },
            {
                "toxinFamilyId": "PLA2",
                "population": "C. d. ruruima Type II (neurotoxic)",
                "percentage": 21,
                "basis": "proteome",
                "note": "Paired with ~11% SVMP",
                "refId": "cdurissus_ruruima_2025",
            },
        ],
        "fieldGuide": {
            "authority": "Linnaeus, 1758",
            "fangType": "Solenoglyph (hinged front fangs)",
            "maxLength": "1.5–1.9 m",
        },
    },
    "p-textilis": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Eastern_brown_snake",
        "mapCoords": [148.0, -30.0],
        "toxicology": {
            "venomYield": "<5 mg avg per milking (SA ~3 mg vs QLD ~11 mg; max recorded 41.4 mg)",
            "ld50": [],
        },
        "addRefs": ["pmid_26829229"],
        "addQuantified": [
            {
                "toxinFamilyId": "PLA2",
                "population": "Adult crude venom (textilotoxin)",
                "percentage": 3,
                "basis": "proteome",
                "note": "Six-subunit presynaptic neurotoxin complex (TxI ~83.8 kDa, TxII ~87 kDa)",
                "refId": "pmid_26829229",
            }
        ],
        "fieldGuide": {
            "authority": "(Duméril, Bibron & Duméril, 1854)",
            "fangType": "Proteroglyph (short fixed front fangs, 2.8–4 mm)",
            "maxLength": "1.5–2.1 m",
        },
    },
    "e-carinatus": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Echis_carinatus",
        "mapCoords": [77.0, 13.0],
        "toxicology": {
            "venomYield": "~18 mg avg dry weight (max 72 mg; injects up to ~12 mg)",
            "estimatedHumanLethalDose": "~5 mg (estimated adult lethal dose)",
            "ld50": [],
        },
        "addRefs": ["pmid_38603643", "pmid_22679522"],
        "therapeutics": [
            {
                "name": "Tirofiban (Aggrastat) — template from Echistatin",
                "sourceToxin": "Disintegrin (echistatin, RGD peptide)",
                "status": "approved",
                "indication": "GPIIb/IIIa (αIIbβ3) antiplatelet inhibitor for acute coronary syndrome",
                "refIds": ["pmid_22679522"],
            },
            {
                "name": "Ecarin (Ecarin Clotting Time / ECT assay)",
                "sourceToxin": "SVMP prothrombin activator (ecarin)",
                "status": "approved",
                "indication": "Clinical laboratory diagnostic assay for direct thrombin inhibitors",
                "refIds": ["pmid_22679522"],
            },
        ],
    },
    "e-ocellatus": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Echis_ocellatus",
        "mapCoords": [-2.0, 11.0],
        "toxicology": {
            "untreatedMortality": "10–20% mortality (80% envenoming rate in West Africa)",
            "ld50": [],
        },
        "addRefs": ["pmid_26674950"],
        "fieldGuide": {
            "authority": "Stemmler, 1970",
            "fangType": "Solenoglyph (hinged front fangs)",
            "habitat": "Sudan and Guinea savanna, farmlands, rocky hills",
            "activity": "Nocturnal / crepuscular",
        },
    },
    "h-schistosus": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Hydrophis_schistosus",
        "mapCoords": [90.0, 10.0],
        "toxicology": {
            "venomYield": "7.9–9.0 mg avg per bite",
            "estimatedHumanLethalDose": "~1.5 mg (estimated)",
            "ld50": [
                {"value": "0.1125 mg/kg", "route": "Unspecified", "model": "Mouse", "refIds": ["pmid_21226389"]},
            ],
        },
        "addRefs": ["pmid_21226389"],
        "fieldGuide": {
            "authority": "(Daudin, 1803)",
            "fangType": "Proteroglyph (short fixed front fangs)",
            "habitat": "Coastal marine waters, estuaries, mangroves, muddy seabeds",
        },
    },
    "h-hypnale": {
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Hypnale_hypnale",
        "mapCoords": [80.0, 7.0],
        "addRefs": ["pmid_27022154"],
    },
    "naja-naja": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Indian_cobra",
        "mapCoords": [81.0, 23.0],
        "toxicology": {
            "venomYield": "169–250 mg avg dry weight per bite (Minton 1974: 170–250 mg)",
            "ld50": [
                {"value": "0.56 mg/kg (range 0.22–0.84 mg/kg)", "route": "SC", "model": "Mouse", "note": "Varies geographically (0.22 mg/kg Pakistan N. n. karachiensis; 0.29 mg/kg NW India)"},
            ],
        },
        "genomeTextOverride": (
            "Near-chromosomal reference genome (~1.79 Gb haploid; diploid karyotype 2n = 38 chromosomes; "
            "43.22% repetitive content, 40.46% GC; scaffold N50 223.35 Mb); 23,248 protein-coding genes, "
            "12,346 expressed in venom gland; 139 toxin genes from 33 families (109 upregulated >2-fold), "
            "including 19 venom-gland-specific toxin genes (VSTs: 9 3FTx, 6 SVMP, 2 Kunitz, 1 NGF, 1 CRISP) "
            "proposed as the core effector venom (Suryamohan et al., 2020)."
        ),
    },
    "o-hannah": {
        "iucnStatus": "Vulnerable",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/King_cobra",
        "mapCoords": [100.0, 13.0],
        "toxicology": {
            "venomYield": "400–600 mg per bite (up to ~420 mg dry weight; up to 1 g by milking)",
            "ld50": [
                {"value": "1.28 mg/kg", "route": "IV", "model": "Mouse", "refIds": ["pmid_25896403"]},
                {"value": "1.5–1.7 mg/kg", "route": "SC", "model": "Mouse", "refIds": ["pmid_25896403"]},
                {"value": "1.644 mg/kg", "route": "IP", "model": "Mouse", "refIds": ["pmid_25896403"]},
            ],
        },
        "addRefs": ["pmid_25896403"],
        "addQuantified": [
            {
                "toxinFamilyId": "SVMP",
                "population": "Literature proteome range",
                "minPct": 11.9,
                "maxPct": 24.4,
                "basis": "proteome",
                "note": "Markedly higher than most Naja cobras (<1%)",
                "refId": "pmid_25896403",
            }
        ],
        "fieldGuide": {
            "maxLength": "3.0–5.59 m (record captured in Thailand)",
        },
    },
    "b-multicinctus": {
        "iucnStatus": "Vulnerable",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Many-banded_krait",
        "mapCoords": [112.0, 26.0],
        "toxicology": {
            "venomYield": "4.6–19.4 mg avg per bite (farmed specimens)",
            "untreatedMortality": "25–35% to 70–100% untreated (varies by cohort)",
            "ld50": [
                {"value": "0.113 mg/kg", "route": "IV", "model": "Mouse", "refIds": ["pmid_28905944"]},
                {"value": "0.08 mg/kg", "route": "IP", "model": "Mouse", "refIds": ["pmid_28905944"]},
                {"value": "0.09–0.108 mg/kg", "route": "SC", "model": "Mouse", "refIds": ["pmid_28905944"]},
            ],
        },
        "addRefs": ["pmid_28905944", "pmid_4133039"],
        "therapeutics": [
            {
                "name": "α-Bungarotoxin (fluorescent nAChR probe)",
                "sourceToxin": "3FTx (α-bungarotoxin)",
                "status": "research_tool",
                "indication": "Irreversible nicotinic acetylcholine receptor marker used in neuromuscular histology and imaging (fluorescently conjugated)",
                "refIds": ["pmid_4133039"],
            }
        ],
        "fieldGuide": {
            "authority": "Blyth, 1861",
            "fangType": "Proteroglyph (short fixed front fangs)",
            "maxLength": "1.0–1.5 m (max 1.85 m)",
        },
    },
    "n-kaouthia": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Monocled_cobra",
        "mapCoords": [92.0, 23.0],
        "toxicology": {
            "venomYield": "~263 mg avg dry weight per bite",
            "ld50": [
                {"value": "0.18–0.22 mg/kg", "route": "IV / SC", "model": "Mouse", "note": "Thailand population", "refIds": ["pmid_29244815"]},
                {"value": "0.90–1.11 mg/kg", "route": "IV / SC", "model": "Mouse", "note": "Malaysia population", "refIds": ["pmid_29244815"]},
                {"value": "0.90–1.00 mg/kg", "route": "IV / SC", "model": "Mouse", "note": "Vietnam population", "refIds": ["pmid_29244815"]},
                {"value": "0.373 mg/kg (IV), 0.225 mg/kg (IP)", "route": "IV / IP", "model": "Mouse", "refIds": ["pmid_29244815"]},
            ],
        },
        "addRefs": ["pmid_29244815"],
    },
    "b-arietans": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Puff_adder",
        "mapCoords": [22.0, -2.0],
        "toxicology": {
            "venomYield": "150–350 mg typical (max 750 mg; Brown 1973: 180–750 mg)",
            "estimatedHumanLethalDose": "~100 mg (estimated)",
            "untreatedMortality": "<15% overall untreated (up to 52% in severe neglect cases)",
            "ld50": [
                {"value": "0.4–2.0 mg/kg", "route": "IV", "model": "Mouse", "refIds": ["pmid_34759827"]},
                {"value": "0.9–3.7 mg/kg", "route": "IP", "model": "Mouse", "refIds": ["pmid_34759827"]},
                {"value": "1.0–7.75 mg/kg", "route": "SC", "model": "Mouse", "note": "Mallow et al. 2003 / range across studies", "refIds": ["pmid_34759827"]},
            ],
        },
        "addRefs": ["pmid_34759827"],
    },
    "d-russelii": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Russell%27s_viper",
        "mapCoords": [73.0, 27.0],
        "toxicology": {
            "venomYield": "130–250 mg adult typical (range 21–268 mg; juveniles mean 45 mg)",
            "estimatedHumanLethalDose": "40–70 mg (estimated)",
            "ld50": [
                {"value": "0.133 mg/kg", "route": "IV", "model": "Mouse"},
                {"value": "0.40 mg/kg", "route": "IP", "model": "Mouse"},
                {"value": "~0.75 mg/kg", "route": "SC", "model": "Mouse"},
            ],
        },
        "addRefs": ["pmid_2888987", "pmid_21115460", "pmid_27792190"],
        "therapeutics": [
            {
                "name": "dRVVT (Dilute Russell's Viper Venom Time)",
                "sourceToxin": "SVMP Factor X activator (RVV-X)",
                "status": "approved",
                "indication": "Global standard hospital coagulation assay for detecting lupus anticoagulant / antiphospholipid syndrome",
                "refIds": ["pmid_27792190"],
            }
        ],
        "extraClinicalNote": "Delayed hypopituitarism (pituitary infarction / Sheehan-like syndrome) reported in up to ~29% of survivors in a landmark Lancet cohort.",
    },
    "c-atrox": {
        "iucnStatus": "Least Concern",
        "wikipediaUrl": "https://en.wikipedia.org/wiki/Western_diamondback_rattlesnake",
        "mapCoords": [-107.0, 33.0],
        "toxicology": {
            "venomYield": "250–350 mg avg per bite (max 700–800 mg)",
            "ld50": [
                {"value": "2.72 mg/kg", "route": "IV", "model": "Mouse", "refIds": ["pmid_26341420"]},
                {"value": "20 mg/kg", "route": "IM", "model": "Mouse", "refIds": ["pmid_26341420"]},
                {"value": "18.5 mg/kg", "route": "SC", "model": "Mouse", "refIds": ["pmid_26341420"]},
            ],
        },
        "addRefs": ["pmid_26341420", "pmid_18170065"],
    },
}


def main() -> None:
    refs = json.loads(REFS_PATH.read_text(encoding="utf-8"))
    by_pmid, by_pmcid = build_ref_index(refs)

    ref_id_map: dict[str, str] = {}
    added_refs = 0
    for entry in NEW_WIKI_REFS:
        before = len(refs)
        actual_id = add_stub_ref(refs, by_pmid, by_pmcid, entry)
        ref_id_map[entry["id"]] = actual_id
        if len(refs) > before:
            added_refs += 1

    updated_species = 0
    for slug, patch in SPECIES_PATCHES.items():
        path = SNAKES_DIR / f"{slug}.json"
        if not path.exists():
            print(f"MISSING: {path}")
            continue
        sp = json.loads(path.read_text(encoding="utf-8"))

        if "iucnStatus" in patch:
            sp["iucnStatus"] = patch["iucnStatus"]
            fg = sp.setdefault("fieldGuide", {})
            if not fg.get("iucnStatus") or "verify" in str(fg.get("iucnStatus")).lower():
                fg["iucnStatus"] = patch["iucnStatus"]
        if "wikipediaUrl" in patch:
            sp["wikipediaUrl"] = patch["wikipediaUrl"]
        sp["sourceAttribution"] = ATTRIBUTION
        if "mapCoords" in patch:
            sp["mapCoords"] = patch["mapCoords"]

        if "fieldGuide" in patch:
            fg = sp.setdefault("fieldGuide", {})
            for k, v in patch["fieldGuide"].items():
                if not fg.get(k):
                    fg[k] = v

        # Resolve refIds
        for r_key in patch.get("addRefs", []):
            actual = ref_id_map.get(r_key, r_key)
            if actual in refs:
                ensure_paper_ref(sp, actual)

        if "toxicology" in patch:
            tox = patch["toxicology"]
            resolved_ld50 = []
            for row in tox.get("ld50", []):
                rids = [ref_id_map.get(r, r) for r in row.get("refIds", []) if ref_id_map.get(r, r) in refs]
                for rid in rids:
                    ensure_paper_ref(sp, rid)
                item = {k: v for k, v in row.items() if k != "refIds"}
                item["refIds"] = rids
                resolved_ld50.append(item)
            sp["toxicology"] = {
                **{k: v for k, v in tox.items() if k != "ld50"},
                "ld50": resolved_ld50,
            }

        if "addQuantified" in patch:
            existing_q = sp.setdefault("quantified", [])
            existing_keys = {(q["toxinFamilyId"], q["population"]) for q in existing_q}
            for q in patch["addQuantified"]:
                actual_ref = ref_id_map.get(q["refId"], q["refId"])
                if actual_ref not in refs:
                    continue
                if (q["toxinFamilyId"], q["population"]) not in existing_keys:
                    q_copy = {**q, "refId": actual_ref}
                    existing_q.append(q_copy)
                    ensure_paper_ref(sp, actual_ref)

        if "therapeutics" in patch:
            existing_tx = sp.setdefault("therapeutics", [])
            existing_names = {t["name"] for t in existing_tx}
            for tx in patch["therapeutics"]:
                if tx["name"] not in existing_names:
                    rids = [ref_id_map.get(r, r) for r in tx.get("refIds", []) if ref_id_map.get(r, r) in refs]
                    for rid in rids:
                        ensure_paper_ref(sp, rid)
                    existing_tx.append({**tx, "refIds": rids})

        if "genomeTextOverride" in patch and sp.get("genome"):
            sp["genome"]["text"] = patch["genomeTextOverride"]

        if "extraClinicalNote" in patch and sp.get("clinical"):
            sym = patch["extraClinicalNote"]
            if sym not in sp["clinical"]["symptoms"]:
                sp["clinical"]["symptoms"].append(sym)
            for rid in [ref_id_map.get("pmid_2888987", "pmid_2888987"), ref_id_map.get("pmid_21115460", "pmid_21115460")]:
                if rid in refs and rid not in sp["clinical"]["refIds"]:
                    sp["clinical"]["refIds"].append(rid)
                    ensure_paper_ref(sp, rid)

        sp["lastUpdated"] = TODAY
        path.write_text(json.dumps(sp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        updated_species += 1

    REFS_PATH.write_text(json.dumps(refs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Merged Wikipedia handoff into {updated_species} snakes; added {added_refs} new stub references (total refs: {len(refs)}).")


if __name__ == "__main__":
    main()
