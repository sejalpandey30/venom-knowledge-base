#!/usr/bin/env python3
"""
Enrich every species JSON with live reviewed venom/toxin protein counts
from the official UniProt REST API (https://rest.uniprot.org).

Usage:
  python scripts/enrich-uniprot.py
"""

from __future__ import annotations

import datetime as dt
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECIES_DIR = ROOT / "data" / "species"
HEADERS = {"User-Agent": "VenomKnowledgeBase-UniProtEnricher/1.0"}


def query_uniprot_count(tax_id: int) -> tuple[int | None, str]:
    query = f'(taxonomy_id:{tax_id}) AND (reviewed:true) AND (keyword:"KW-0800" OR keyword:"KW-0872")'
    encoded = urllib.parse.quote(query)
    api_url = f"https://rest.uniprot.org/uniprotkb/search?query={encoded}&size=0&format=json"
    web_url = f"https://www.uniprot.org/uniprotkb?query={encoded}"
    req = urllib.request.Request(api_url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            total = resp.headers.get("X-Total-Results")
            if total is not None and total.isdigit():
                return int(total), web_url
            return None, web_url
    except Exception:
        return None, web_url


def main() -> int:
    today = dt.date.today().isoformat()
    files = sorted(
        p for p in SPECIES_DIR.rglob("*.json") if not p.name.startswith("_")
    )
    print(f"Querying UniProt REST API for {len(files)} species...")
    updated = 0
    for idx, f in enumerate(files, 1):
        data = json.loads(f.read_text(encoding="utf-8"))
        if data.get("uniprotData"):
            continue
        tax_id = data.get("taxonomy", {}).get("ncbiTaxId")
        if not tax_id:
            print(f"  [{idx:02d}/{len(files)}] {data['scientificName']:<28} skipped (no ncbiTaxId)")
            continue
        count, web_url = query_uniprot_count(int(tax_id))
        if count is not None:
            data["uniprotData"] = {
                "reviewedVenomProteins": count,
                "queryUrl": web_url,
                "checkedAt": today,
            }
            # Ensure UniProt link exists in externalLinks
            links = data.get("externalLinks", [])
            if not any(l.get("source") == "UniProt" for l in links):
                links.insert(0, {
                    "label": f"UniProt Tox-Prot ({count} reviewed)",
                    "source": "UniProt",
                    "url": web_url,
                })
                data["externalLinks"] = links
            f.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            updated += 1
            print(f"  [{idx:02d}/{len(files)}] {data['scientificName']:<28} -> {count} reviewed venom proteins")
        else:
            print(f"  [{idx:02d}/{len(files)}] {data['scientificName']:<28} -> failed")
        time.sleep(0.2)
    print(f"Updated {updated}/{len(files)} species with UniProt Tox-Prot counts.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
