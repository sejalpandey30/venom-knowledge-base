#!/usr/bin/env python3
"""
Enrich the initial 20 snake species profiles with clinical summaries,
symptom lists, onset timing, and documented therapeutic/drug-discovery leads
grounded in each species' existing verified reference list.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SNAKES_DIR = ROOT / "data" / "species" / "snakes"

ENRICHMENTS = {
    "naja-naja.json": {
        "clinical": {
            "summary": "Systemic descending neuromuscular paralysis combined with pronounced local cytotoxic injury (pain, swelling, blistering, and potential tissue necrosis).",
            "symptoms": [
                "Ptosis, ophthalmoplegia, and bulbar weakness",
                "Progressive respiratory muscle paralysis",
                "Severe local pain, edema, blistering, and necrosis",
                "Nausea, vomiting, and abdominal pain in early systemic envenoming",
            ],
            "onset": "30 minutes to 6 hours",
            "refIds": ["naja_naja_pmc8402536", "pmid_26506536"],
            "needsDetail": False,
        }
    },
    "b-caeruleus.json": {
        "clinical": {
            "summary": "Typically nocturnal, painless bite with minimal local signs followed by delayed presynaptic neuromuscular paralysis that can progress rapidly to respiratory failure.",
            "symptoms": [
                "Minimal or absent local pain/swelling (delays diagnosis)",
                "Abdominal cramping and early vomiting",
                "Ptosis, dysphagia, and descending flaccid paralysis",
                "Respiratory arrest; slower reversal due to presynaptic β-bungarotoxin",
            ],
            "onset": "Delayed (1–12 hours)",
            "refIds": ["pmid_28476572", "rashmi_2024_fphar"],
            "needsDetail": False,
        }
    },
    "e-carinatus.json": {
        "clinical": {
            "summary": "Causes severe local pain, progressive swelling, blistering, and systemic venom-induced consumption coagulopathy with spontaneous hemorrhage.",
            "symptoms": [
                "Immediate local pain, swelling, and hemorrhagic blistering",
                "Persistent bleeding from fang marks and mucosal sites",
                "Defibrination / incoagulable blood (prolonged 20-min WBCT)",
                "Local tissue necrosis and secondary acute kidney injury in severe bites",
            ],
            "onset": "Minutes (local) to hours (coagulopathy)",
            "refIds": ["pmid_29215036", "pmc12845857"],
            "needsDetail": False,
        }
    },
    "o-hannah.json": {
        "clinical": {
            "summary": "Rapidly progressive, high-volume neurotoxic envenoming leading to respiratory paralysis alongside substantial local pain, swelling, and tissue damage.",
            "symptoms": [
                "Rapid ptosis, blurred vision, and slurred speech",
                "Bulbar and respiratory muscle paralysis",
                "Local pain, swelling, and tissue necrosis",
                "Hypotension or cardiovascular collapse in severe bites",
            ],
            "onset": "Rapid (15–60 minutes)",
            "refIds": ["scielo_ohannah_jvatitd", "pmc4566206"],
            "needsDetail": False,
        }
    },
    "n-kaouthia.json": {
        "clinical": {
            "summary": "Potent postsynaptic neurotoxicity paired with variable local cytotoxicity and necrosis; high-α-neurotoxin bites can progress swiftly to respiratory arrest.",
            "symptoms": [
                "Ptosis, diplopia, and difficulty swallowing",
                "Progressive descending respiratory paralysis",
                "Local swelling, pain, blistering, and dermonecrosis",
            ],
            "onset": "30 minutes to 4 hours",
            "refIds": ["pmid_25771242", "peerj_3142"],
            "needsDetail": False,
        }
    },
    "d-polylepis.json": {
        "clinical": {
            "summary": "Fast-onset, severe neurotoxic envenoming driven by dendrotoxins and α-neurotoxins, with early paresthesia, fasciculations, and rapid respiratory paralysis.",
            "symptoms": [
                "Minimal local swelling with rapid systemic onset",
                "Perioral paresthesia, metallic taste, and fasciculations",
                "Ptosis, dysphagia, and dysarthria",
                "Rapid respiratory failure and cardiovascular collapse if untreated",
            ],
            "onset": "Very rapid (15–60 minutes)",
            "refIds": ["pmid_25688917", "redureau_2025_toxins"],
            "needsDetail": False,
        },
        "therapeutics": [
            {
                "name": "Mambalgins (ASIC blockers)",
                "sourceToxin": "3FTx peptides",
                "status": "preclinical",
                "indication": "Non-opioid analgesia via acid-sensing ion channel (ASIC) inhibition",
                "refIds": ["pmid_41155192"],
            },
            {
                "name": "Dendrotoxins & Fasciculins",
                "sourceToxin": "Kunitz / 3FTx",
                "status": "research_tool",
                "indication": "Selective Kv1 K⁺ channel and acetylcholinesterase pharmacology probes",
                "refIds": ["pmid_41155192"],
            },
        ],
    },
    "c-atrox.json": {
        "clinical": {
            "summary": "Hemorrhagic and cytotoxic viperid envenoming marked by severe local pain, progressive swelling, tissue injury, thrombocytopenia, and consumptive coagulopathy.",
            "symptoms": [
                "Immediate intense local pain and rapid limb edema",
                "Ecchymosis, hemorrhagic bullae, and local necrosis",
                "Hypofibrinogenemia and thrombocytopenia",
                "Systemic bleeding, hypotension, and fasciculations",
            ],
            "onset": "Immediate (minutes)",
            "refIds": ["pmc8066378", "pmid_36508672"],
            "needsDetail": False,
        }
    },
    "b-asper.json": {
        "clinical": {
            "summary": "Leading cause of severe snakebite in Central America; causes intense local necrosis, hemorrhage, myonecrosis, consumptive coagulopathy, and acute kidney injury.",
            "symptoms": [
                "Severe local pain, massive edema, and blistering",
                "Extensive local hemorrhage and myonecrosis (risk of compartment syndrome)",
                "Incoagulable blood and systemic gingival/internal bleeding",
                "Hypotension, shock, and acute kidney injury",
            ],
            "onset": "Immediate local effects; systemic within hours",
            "refIds": ["pmid_18557640", "pmid_19539636"],
            "needsDetail": False,
        }
    },
    "b-arietans.json": {
        "clinical": {
            "summary": "Potently cytotoxic and hemorrhagic envenoming characterized by extreme local pain, massive swelling, blistering, tissue necrosis, and systemic hypotension.",
            "symptoms": [
                "Severe local pain, progressive swelling, and ecchymosis",
                "Large hemorrhagic blisters and deep tissue necrosis",
                "Spontaneous bleeding and thrombocytopenia",
                "Hypotension, tachycardia, and secondary wound infection",
            ],
            "onset": "Immediate local effects (minutes)",
            "refIds": ["pmc4052254", "pmc11524477"],
            "needsDetail": False,
        }
    },
    "n-nigricollis.json": {
        "clinical": {
            "summary": "Unlike classic neurotoxic cobras, spitting cobra bites produce prominent cytotoxic dermonecrosis with minimal neurotoxicity; venom spat into eyes causes acute ophthalmia.",
            "symptoms": [
                "Severe local pain, blistering, and progressive dermonecrosis",
                "PLA2-mediated anticoagulant effects (mild oozing/bruising)",
                "Ocular pain, conjunctivitis, and corneal injury if venom enters eyes",
            ],
            "onset": "Minutes to hours",
            "refIds": ["dingwoke_2021_toxicon", "kazandjian_nnigricollis"],
            "needsDetail": False,
        }
    },
    "b-multicinctus.json": {
        "clinical": {
            "summary": "Classically painless bite with minimal local signs followed by potent α- and β-bungarotoxin-mediated presynaptic and postsynaptic respiratory paralysis.",
            "symptoms": [
                "Minimal local pain or swelling at bite site",
                "Ptosis, diplopia, and bulbar palsy",
                "Severe progressive respiratory muscle paralysis",
                "Prolonged ventilation often required due to presynaptic nerve terminal damage",
            ],
            "onset": "Delayed (1–8 hours)",
            "refIds": ["oh_2021_bmulticinctus", "pmc7728252"],
            "needsDetail": False,
        }
    },
    "o-scutellatus.json": {
        "clinical": {
            "summary": "High-mortality Australo-Papuan elapid envenoming combining severe presynaptic neurotoxicity, rapid venom-induced consumption coagulopathy (VICC), and myotoxicity.",
            "symptoms": [
                "Venom-induced consumption coagulopathy and systemic bleeding",
                "Ptosis, ophthalmoplegia, and prolonged flaccid paralysis",
                "Myotoxicity / rhabdomyolysis and secondary acute kidney injury",
                "Headache, nausea, vomiting, and early collapse",
            ],
            "onset": "Rapid (30 minutes to 3 hours)",
            "refIds": ["pmc7472000", "pmc12567702"],
            "needsDetail": False,
        }
    },
    "p-textilis.json": {
        "clinical": {
            "summary": "Rapid, potentially fatal procoagulant venom-induced consumption coagulopathy (VICC), microangiopathic hemolytic anemia, acute kidney injury, and early cardiovascular collapse.",
            "symptoms": [
                "Often minor local pain or fang marks",
                "Early collapse, hypotension, and headache/vomiting",
                "Severe defibrination coagulopathy and major hemorrhage",
                "Microangiopathic hemolytic anemia and acute renal failure",
            ],
            "onset": "Very rapid (minutes to 1 hour)",
            "refIds": ["pmid_26079951", "pmc13700484"],
            "needsDetail": False,
        },
        "therapeutics": [
            {
                "name": "Textilinin-1 (Q8008)",
                "sourceToxin": "Kunitz serine protease inhibitor",
                "status": "clinical_trial",
                "indication": "Plasmin inhibitor investigated as an antifibrinolytic to reduce surgical bleeding",
                "refIds": ["pmid_26079951"],
            }
        ],
    },
    "c-durissus.json": {
        "clinical": {
            "summary": "Unusually neurotoxic and myotoxic rattlesnake envenoming driven by crotoxin, causing minimal local swelling alongside ptosis, rhabdomyolysis, and acute kidney injury.",
            "symptoms": [
                "Minimal local pain or edema (except rare Type I hemorrhagic ruruima)",
                "Myasthenic facies, ptosis, and blurred vision",
                "Generalized muscle pain and dark myoglobinuric urine (rhabdomyolysis)",
                "Acute kidney injury and variable mild coagulopathy",
            ],
            "onset": "1–6 hours",
            "refIds": ["pmc7449379", "pmc5427561", "cdurissus_ruruima_2025"],
            "needsDetail": False,
        }
    },
    "b-jararaca.json": {
        "clinical": {
            "summary": "Major Brazilian viperid bite producing severe local edema, hemorrhage, blistering, and necrosis; juvenile bites disproportionately trigger systemic coagulopathy.",
            "symptoms": [
                "Intense local pain, swelling, and ecchymosis",
                "Blistering, local necrosis, and compartment syndrome risk",
                "Systemic coagulopathy and bleeding (prominent in juvenile bites)",
                "Shock and acute kidney injury in severe envenoming",
            ],
            "onset": "Immediate (minutes)",
            "refIds": ["pmc3302817", "pmc8191990"],
            "needsDetail": False,
        },
        "therapeutics": [
            {
                "name": "Captopril (ACE inhibitor template)",
                "sourceToxin": "Bradykinin-potentiating peptides (BPPs)",
                "status": "approved",
                "indication": "Landmark oral ACE inhibitor for hypertension and heart failure derived from B. jararaca BPPs",
                "refIds": ["pmc7179968"],
            }
        ],
    },
    "c-rhodostoma.json": {
        "clinical": {
            "summary": "Causes significant local pain, hemorrhagic blistering, necrosis, thrombocytopenia, and persistent defibrination coagulopathy across Southeast Asia.",
            "symptoms": [
                "Local swelling, bruising, blistering, and necrosis",
                "Persistent oozing and systemic hemorrhage",
                "Consumptive coagulopathy and severe thrombocytopenia",
                "Shock and acute kidney injury if untreated",
            ],
            "onset": "Minutes (local) to hours (coagulopathy)",
            "refIds": ["pmc6266455", "pmc12737782"],
            "needsDetail": False,
        },
        "therapeutics": [
            {
                "name": "Ancrod (defibrinogenating enzyme)",
                "sourceToxin": "Thrombin-like SVSP",
                "status": "clinical_trial",
                "indication": "Studied as a defibrinogenating anticoagulant in acute ischemic stroke and thrombosis",
                "refIds": ["pmc6266455"],
            }
        ],
    },
    "h-schistosus.json": {
        "clinical": {
            "summary": "Marine elapid bite characterized by minimal local pain followed by severe systemic myotoxicity (rhabdomyolysis), neuromuscular paralysis, hyperkalemia, and acute kidney injury.",
            "symptoms": [
                "Minimal or painless bite marks",
                "Severe muscle stiffness, pain, and myoglobinuria (dark urine)",
                "Hyperkalemia with risk of cardiac arrhythmia",
                "Ptosis, dysphagia, and respiratory paralysis",
                "Acute kidney injury secondary to rhabdomyolysis",
            ],
            "onset": "30 minutes to 3 hours",
            "refIds": ["pmid_26047715", "pmc4848613"],
            "needsDetail": False,
        }
    },
    "e-ocellatus.json": {
        "clinical": {
            "summary": "Leading cause of fatal hemorrhagic snakebite in West Africa, causing severe local swelling, blistering, incoagulable blood, and life-threatening systemic bleeding.",
            "symptoms": [
                "Local pain, swelling, and hemorrhagic blistering",
                "Persistent bleeding from bite, gums, and gastrointestinal tract",
                "Prolonged clotting time / defibrination coagulopathy",
                "Hypotension, anemia, and risk of intracranial hemorrhage",
            ],
            "onset": "Minutes (local) to hours (systemic hemorrhage)",
            "refIds": ["eocellatus_jprot_71", "pmc2877433"],
            "needsDetail": False,
        }
    },
}


def main() -> int:
    count = 0
    for filename, patch in ENRICHMENTS.items():
        path = SNAKES_DIR / filename
        if not path.exists():
            print(f"MISSING: {path}")
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        for key, value in patch.items():
            data[key] = value
        data["lastUpdated"] = "2026-12-21"
        path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        count += 1
    print(f"Enriched {count} existing snake profiles.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
