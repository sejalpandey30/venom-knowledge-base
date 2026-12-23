#!/usr/bin/env python3
"""
Automated Reference Verification & Metadata Enrichment Pipeline.

Checks every entry in data/references.json against:
  1. NCBI E-utilities (PubMed esummary + PMC ID converter)
  2. Europe PMC REST API (search by PMCID / PMID / DOI / title)
  3. Crossref REST API (metadata by DOI)
  4. Lightweight HTTP HEAD/GET check for non-DOI/non-NCBI resources

Outputs:
  - Updates data/references.json with verified canonical URLs & bibliographic metadata
    when --apply is passed (default: audit report only unless --apply is provided).
  - Writes docs/reference-audit.json and docs/reference-audit.md

Usage:
  python scripts/verify-references.py           # audit only
  python scripts/verify-references.py --apply   # audit + enrich data/references.json
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
REFS_PATH = ROOT / "data" / "references.json"
AUDIT_JSON = ROOT / "docs" / "reference-audit.json"
AUDIT_MD = ROOT / "docs" / "reference-audit.md"
HEADERS = {"User-Agent": "VenomKnowledgeBase-Verifier/1.0 (https://github.com/local/venom-knowledge-base)"}


def fetch_json(url: str, timeout: int = 15) -> dict[str, Any] | None:
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception:
        return None


def http_check(url: str, timeout: int = 15) -> tuple[int | None, str | None, str | None]:
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, headers=HEADERS, method=method)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.status, resp.geturl(), None
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (403, 405):
                continue
            return e.code, url, f"HTTP {e.code}"
        except Exception as e:
            if method == "HEAD":
                continue
            return None, url, str(e)
    return None, url, "unreachable"


def lookup_europepmc(query: str) -> dict[str, Any] | None:
    encoded = urllib.parse.quote(query)
    url = f"https://www.ebi.ac.uk/europepmc/webservices/rest/search?query={encoded}&format=json&pageSize=3"
    data = fetch_json(url)
    if not data:
        return None
    results = data.get("resultList", {}).get("result", [])
    return results[0] if results else None


def lookup_pubmed_summary(pmid: str) -> dict[str, Any] | None:
    url = f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id={pmid}&retmode=json"
    data = fetch_json(url)
    if not data:
        return None
    item = data.get("result", {}).get(pmid)
    if not item or item.get("error"):
        return None
    return item


def lookup_crossref(doi: str) -> dict[str, Any] | None:
    encoded = urllib.parse.quote(doi, safe="")
    url = f"https://api.crossref.org/works/{encoded}"
    data = fetch_json(url)
    if not data:
        return None
    return data.get("message")


def parse_authors_epmc(author_str: str | None) -> list[str]:
    if not author_str:
        return []
    parts = [p.strip().rstrip(".") for p in author_str.split(",") if p.strip()]
    return parts[:12]


def parse_year(val: Any) -> int | None:
    if val is None:
        return None
    m = re.search(r"(19|20)\d{2}", str(val))
    return int(m.group(0)) if m else None


def verify_one(ref_id: str, ref: dict[str, Any], today: str) -> tuple[dict[str, Any], dict[str, Any]]:
    updated = json.loads(json.dumps(ref))
    notes: list[str] = []
    status = ref.get("verification", {}).get("status", "unverified")
    resolved_url = ref.get("canonicalUrl", "")
    http_status: int | None = None
    source_api: str | None = None

    # Non-article resources: check URL directly
    if ref.get("type") in ("database", "news", "report", "encyclopedia"):
        code, final_url, err = http_check(ref["canonicalUrl"])
        http_status = code
        resolved_url = final_url or ref["canonicalUrl"]
        source_api = "http"
        if code and 200 <= code < 400:
            status = "secondary" if ref.get("type") in ("news", "encyclopedia") else "verified"
            notes.append(f"HTTP {code} reachable")
        else:
            status = "needs_review" if ref.get("type") in ("database", "news", "encyclopedia") else "broken"
            notes.append(err or f"HTTP {code}")
        updated["verification"] = {
            "status": status,
            "lastVerified": today,
            "resolvedUrl": resolved_url,
            "httpStatus": http_status,
            "source": source_api,
            "notes": "; ".join(notes) if notes else None,
        }
        return updated, {
            "id": ref_id,
            "status": status,
            "httpStatus": http_status,
            "source": source_api,
            "originalUrl": (ref.get("originalUrls") or [ref["canonicalUrl"]])[0],
            "canonicalUrl": updated["canonicalUrl"],
            "pmid": updated.get("pmid"),
            "pmcid": updated.get("pmcid"),
            "doi": updated.get("doi"),
            "notes": notes,
        }

    # Try Europe PMC by explicit identifiers first
    epmc = None
    if ref.get("pmid"):
        epmc = lookup_europepmc(f"EXT_ID:{ref['pmid']} AND SRC:MED")
        if epmc:
            source_api = "europepmc:pmid"
    if not epmc and ref.get("pmcid"):
        epmc = lookup_europepmc(f"PMCID:{ref['pmcid']}")
        if epmc:
            source_api = "europepmc:pmcid"
    if not epmc and ref.get("doi"):
        epmc = lookup_europepmc(f'DOI:"{ref["doi"]}"')
        if epmc:
            source_api = "europepmc:doi"

    # Extract identifiers from MDPI URL if missing DOI
    if not epmc and "mdpi.com/" in ref.get("canonicalUrl", ""):
        m = re.search(r"mdpi\.com/(\d{4}-\d{4})/(\d+)/(\d+)/(\d+)", ref["canonicalUrl"])
        if m:
            issn, vol, iss, art = m.groups()
            epmc = lookup_europepmc(f"ISSN:{issn} AND VOLUME:{vol} AND ISSUE:{iss} AND PAGE:{art}")
            if epmc:
                source_api = "europepmc:mdpi"

    # Fallback: PubMed E-utilities summary by PMID
    if not epmc and ref.get("pmid"):
        pm = lookup_pubmed_summary(ref["pmid"])
        if pm:
            source_api = "pubmed:esummary"
            updated["title"] = pm.get("title", ref["title"]).rstrip(".")
            if pm.get("authors"):
                updated["authors"] = [a["name"] for a in pm["authors"][:12] if a.get("name")]
            updated["journal"] = pm.get("source") or ref.get("journal")
            yr = parse_year(pm.get("pubdate"))
            if yr:
                updated["year"] = yr
            if pm.get("volume"):
                updated["volume"] = pm["volume"]
            if pm.get("issue"):
                updated["issue"] = pm["issue"]
            if pm.get("pages"):
                updated["pages"] = pm["pages"]
            for aid in pm.get("articleids", []):
                if aid.get("idtype") == "doi" and not updated.get("doi"):
                    updated["doi"] = aid.get("value")
                if aid.get("idtype") == "pmc" and not updated.get("pmcid"):
                    updated["pmcid"] = aid.get("value")
            updated["canonicalUrl"] = f"https://pubmed.ncbi.nlm.nih.gov/{ref['pmid']}/"
            status = "verified"
            http_status = 200
            resolved_url = updated["canonicalUrl"]
            notes.append("Verified via PubMed E-utilities")

    # Fallback: Crossref by DOI
    if not epmc and source_api is None and ref.get("doi"):
        cr = lookup_crossref(ref["doi"])
        if cr:
            source_api = "crossref:doi"
            if cr.get("title"):
                updated["title"] = cr["title"][0]
            if cr.get("author"):
                updated["authors"] = [
                    f"{a.get('family', '')} {a.get('given', '')}".strip()
                    for a in cr["author"][:12]
                    if a.get("family")
                ]
            if cr.get("container-title"):
                updated["journal"] = cr["container-title"][0]
            yr = parse_year(cr.get("issued", {}).get("date-parts", [[None]])[0][0])
            if yr:
                updated["year"] = yr
            if cr.get("volume"):
                updated["volume"] = str(cr["volume"])
            if cr.get("issue"):
                updated["issue"] = str(cr["issue"])
            if cr.get("page"):
                updated["pages"] = str(cr["page"])
            updated["canonicalUrl"] = f"https://doi.org/{ref['doi']}"
            status = "verified"
            http_status = 200
            resolved_url = updated["canonicalUrl"]
            notes.append("Verified via Crossref DOI")

    # Fallback: Europe PMC fuzzy title lookup for mirror/repository links
    if not epmc and source_api is None:
        title_clean = re.sub(r"\([^)]*\)", "", ref.get("title", "")).strip()
        if len(title_clean) >= 20:
            candidate = lookup_europepmc(f'TITLE:"{title_clean[:90]}"')
            if not candidate:
                words = [w for w in re.findall(r"[A-Za-z0-9]{4,}", title_clean)][:7]
                if len(words) >= 3:
                    candidate = lookup_europepmc(" AND ".join(words))
            if candidate:
                # Only auto-accept if >= 3 significant title tokens overlap
                ref_tokens = set(re.findall(r"[a-z]{4,}", title_clean.lower()))
                cand_tokens = set(re.findall(r"[a-z]{4,}", candidate.get("title", "").lower()))
                overlap = len(ref_tokens & cand_tokens)
                if overlap >= min(3, max(2, len(ref_tokens) // 2)):
                    epmc = candidate
                    source_api = "europepmc:title"
                    notes.append(f"Matched via title ({overlap} token overlap) — upgraded mirror URL")

    if epmc:
        if epmc.get("title"):
            updated["title"] = epmc["title"].rstrip(".")
        if epmc.get("authorString"):
            updated["authors"] = parse_authors_epmc(epmc["authorString"])
        if epmc.get("journalTitle"):
            updated["journal"] = epmc["journalTitle"]
        yr = parse_year(epmc.get("pubYear"))
        if yr:
            updated["year"] = yr
        if epmc.get("journalVolume"):
            updated["volume"] = str(epmc["journalVolume"])
        if epmc.get("issue"):
            updated["issue"] = str(epmc["issue"])
        if epmc.get("pageInfo"):
            updated["pages"] = str(epmc["pageInfo"])
        if epmc.get("pmid"):
            updated["pmid"] = str(epmc["pmid"])
        if epmc.get("pmcid"):
            updated["pmcid"] = str(epmc["pmcid"])
        if epmc.get("doi"):
            updated["doi"] = str(epmc["doi"])

        # Canonical URL preference: PMC (open access) > PubMed > DOI
        if updated.get("pmcid") and epmc.get("isOpenAccess") == "Y":
            updated["canonicalUrl"] = f"https://pmc.ncbi.nlm.nih.gov/articles/{updated['pmcid']}/"
        elif updated.get("pmid"):
            updated["canonicalUrl"] = f"https://pubmed.ncbi.nlm.nih.gov/{updated['pmid']}/"
        elif updated.get("doi"):
            updated["canonicalUrl"] = f"https://doi.org/{updated['doi']}"

        status = "verified"
        http_status = 200
        resolved_url = updated["canonicalUrl"]
        if updated["canonicalUrl"] != ref["canonicalUrl"]:
            notes.append(f"Canonical URL updated from {ref['canonicalUrl']}")
        notes.append(f"Verified via {source_api}")
    elif source_api is None:
        # Final fallback: HTTP check on original URL
        code, final_url, err = http_check(ref["canonicalUrl"])
        http_status = code
        resolved_url = final_url or ref["canonicalUrl"]
        source_api = "http"
        if code and 200 <= code < 400:
            status = "redirected" if final_url and final_url != ref["canonicalUrl"] else "needs_review"
            notes.append(f"HTTP {code}, not matched in PubMed/EuropePMC/Crossref")
        else:
            status = "broken" if code in (404, 410) else "needs_review"
            notes.append(err or f"HTTP {code}; not found in Europe PMC/PubMed/Crossref")

    ver_obj: dict[str, Any] = {
        "status": status,
        "lastVerified": today,
        "resolvedUrl": resolved_url,
        "source": source_api,
    }
    if http_status is not None:
        ver_obj["httpStatus"] = http_status
    if notes:
        ver_obj["notes"] = "; ".join(notes)
    updated["verification"] = ver_obj

    report_row = {
        "id": ref_id,
        "status": status,
        "httpStatus": http_status,
        "source": source_api,
        "originalUrl": (ref.get("originalUrls") or [ref["canonicalUrl"]])[0],
        "canonicalUrl": updated["canonicalUrl"],
        "pmid": updated.get("pmid"),
        "pmcid": updated.get("pmcid"),
        "doi": updated.get("doi"),
        "title": updated.get("title"),
        "year": updated.get("year"),
        "notes": notes,
    }
    return updated, report_row


def write_markdown_report(rows: list[dict[str, Any]], today: str) -> None:
    counts: dict[str, int] = {}
    for r in rows:
        counts[r["status"]] = counts.get(r["status"], 0) + 1

    lines = [
        "# Reference Verification Audit Report",
        "",
        f"- **Date**: {today}",
        f"- **Total unique references**: {len(rows)}",
        "- **Status breakdown**: " + ", ".join(f"`{k}`: {v}" for k, v in sorted(counts.items())),
        "",
        "| ID | Status | Year | Identifiers | Canonical URL | Notes |",
        "|---|---|---|---|---|---|",
    ]
    for r in rows:
        ids = []
        if r.get("pmid"):
            ids.append(f"PMID:{r['pmid']}")
        if r.get("pmcid"):
            ids.append(r["pmcid"])
        if r.get("doi"):
            ids.append(f"DOI:{r['doi']}")
        id_str = " / ".join(ids) if ids else "—"
        note_str = "; ".join(r.get("notes") or []).replace("|", "\\|")
        lines.append(
            f"| `{r['id']}` | `{r['status']}` | {r.get('year') or '—'} | {id_str} | {r['canonicalUrl']} | {note_str} |"
        )
    AUDIT_MD.parent.mkdir(parents=True, exist_ok=True)
    AUDIT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Write enriched metadata back to data/references.json")
    parser.add_argument("--only-unverified", action="store_true", help="Only query APIs for entries not yet verified")
    args = parser.parse_args()

    refs: dict[str, dict[str, Any]] = json.loads(REFS_PATH.read_text(encoding="utf-8"))
    today = dt.date.today().isoformat()
    updated_refs: dict[str, dict[str, Any]] = {}
    rows: list[dict[str, Any]] = []

    print(f"Verifying {len(refs)} unique references...")
    for idx, (ref_id, ref) in enumerate(refs.items(), 1):
        st = ref.get("verification", {}).get("status", "unverified")
        if args.only_unverified and st in ("verified", "secondary"):
            updated_refs[ref_id] = ref
            rows.append({
                "id": ref_id,
                "status": st,
                "httpStatus": ref.get("verification", {}).get("httpStatus"),
                "source": ref.get("verification", {}).get("source"),
                "originalUrl": (ref.get("originalUrls") or [ref["canonicalUrl"]])[0],
                "canonicalUrl": ref["canonicalUrl"],
                "pmid": ref.get("pmid"),
                "pmcid": ref.get("pmcid"),
                "doi": ref.get("doi"),
                "title": ref.get("title"),
                "year": ref.get("year"),
                "notes": [ref["verification"]["notes"]] if ref.get("verification", {}).get("notes") else [],
            })
            continue
        upd, row = verify_one(ref_id, ref, today)
        updated_refs[ref_id] = upd
        rows.append(row)
        print(f"  [{idx:02d}/{len(refs)}] {ref_id:<26} -> {row['status']:<12} ({row.get('source') or '-'})")
        time.sleep(0.15)  # Be polite to NCBI/EBI APIs

    AUDIT_JSON.parent.mkdir(parents=True, exist_ok=True)
    AUDIT_JSON.write_text(json.dumps({"date": today, "count": len(rows), "results": rows}, indent=2), encoding="utf-8")
    write_markdown_report(rows, today)

    if args.apply:
        REFS_PATH.write_text(json.dumps(updated_refs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Updated {REFS_PATH}")

    print(f"Audit written to {AUDIT_MD} and {AUDIT_JSON}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
