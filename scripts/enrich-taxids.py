#!/usr/bin/env python3
"""
Look up exact NCBI Taxonomy IDs for any species record missing taxonomy.ncbiTaxId
and add the NCBI Taxonomy external link.
"""

from __future__ import annotations

import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECIES_DIR = ROOT / "data" / "species"
HEADERS = {"User-Agent": "VenomKnowledgeBase-TaxID/1.0"}


def fetch_taxid(sci_name: str) -> int | None:
    q = urllib.parse.quote(f'"{sci_name}"[Scientific Name]')
    url = f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=taxonomy&term={q}&retmode=json"
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        ids = data.get("esearchresult", {}).get("idlist", [])
        return int(ids[0]) if ids else None
    except Exception as exc:
        print(f"  WARN {sci_name}: {exc}")
        return None


def main() -> None:
    updated = 0
    for path in sorted(SPECIES_DIR.rglob("*.json")):
        if path.name.startswith("_"):
            continue
        sp = json.loads(path.read_text(encoding="utf-8"))
        if sp.get("taxonomy", {}).get("ncbiTaxId"):
            continue
        sci = sp["scientificName"]
        taxid = fetch_taxid(sci)
        if taxid:
            sp["taxonomy"]["ncbiTaxId"] = taxid
            links = sp.setdefault("externalLinks", [])
            ncbi_url = f"https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id={taxid}"
            if not any(l.get("source") == "NCBI Taxonomy" for l in links):
                links.append({"label": f"NCBI Taxonomy {taxid}", "source": "NCBI Taxonomy", "url": ncbi_url})
            path.write_text(json.dumps(sp, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"  {sci} -> TaxID {taxid}")
            updated += 1
        else:
            print(f"  NOT FOUND: {sci}")
        time.sleep(0.35)
    print(f"Updated NCBI TaxIDs for {updated} species.")


if __name__ == "__main__":
    main()
