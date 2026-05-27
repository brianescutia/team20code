#!/usr/bin/env python3
"""
process_platform_stargraph.py
ECS 163 Final Project - "Platform Impact Stargraph" preprocessing.

Reads the raw student social-media survey CSV, groups rows by the social
media platform, and writes a small JSON file the D3 radar/star chart can load.

WHAT IT COMPUTES (per platform = Most_Used_Platform):
  - Daily Usage    : average of Avg_Daily_Usage_Hours        (hours/day)
  - Academic Impact: PERCENT of rows where Affects_Academic_Performance == "Yes"
                     (this column is categorical Yes/No, so we summarize it as
                      a percentage instead of averaging text)
  - Sleep Hours    : average of Sleep_Hours_Per_Night         (hours/night)
  - Mental Health  : average of Mental_Health_Score           (score, higher = better)
  - Conflicts      : average of Conflicts_Over_Social_Media   (count, higher = more)
  - Addiction Score: average of Addicted_Score                (score, higher = more)
  - Relationship   : MOST COMMON Relationship_Status          (categorical -> not averaged)

NORMALIZATION (for the radar shape only):
  Each numeric metric is min-max scaled ACROSS THE PLATFORM AVERAGES so the
  radar uses the full 0..1 range and differences between platforms are visible.
    normalizedValue = (avg - minAvgOfAllPlatforms) / (maxAvg - minAvg)
  So 0 = the platform with the LOWEST average for that metric in this dataset,
  and 1 = the platform with the HIGHEST average. This is a RELATIVE position,
  not an absolute score. The raw averages are kept for the tooltip / details
  panel so nothing is hidden.

HONESTY NOTE:
  These are associations observed IN THIS DATASET only. The chart does not show
  that any platform CAUSES worse sleep, mental health, or academics. We keep the
  natural direction of every axis (we never flip values) and label what "higher"
  means on each axis so the picture is not misleading.

Usage:
    python3 scripts/process_platform_stargraph.py
"""

import csv
import json
import os
from collections import Counter, defaultdict

# Resolve paths relative to the repo root (this file lives in scripts/).
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_CSV = os.path.join(REPO_ROOT, "data", "raw", "Students Social Media Addiction.csv")
OUT_JSON = os.path.join(REPO_ROOT, "data", "processed", "platform_stargraph.json")

# Columns we rely on. If the CSV ever changes, we fail loudly instead of guessing.
PLATFORM_COL = "Most_Used_Platform"
ACADEMIC_COL = "Affects_Academic_Performance"   # categorical Yes/No
RELATIONSHIP_COL = "Relationship_Status"         # categorical
NUMERIC_COLS = {
    # axis name        : csv column
    "Daily Usage":      "Avg_Daily_Usage_Hours",
    "Sleep Hours":      "Sleep_Hours_Per_Night",
    "Mental Health":    "Mental_Health_Score",
    "Conflicts":        "Conflicts_Over_Social_Media",
    "Addiction Score":  "Addicted_Score",
}
REQUIRED_COLS = [PLATFORM_COL, ACADEMIC_COL, RELATIONSHIP_COL] + list(NUMERIC_COLS.values())

# Axis order shown on the radar (Academic Impact is inserted after Daily Usage).
AXIS_ORDER = [
    "Daily Usage",
    "Academic Impact",
    "Sleep Hours",
    "Mental Health",
    "Conflicts",
    "Addiction Score",
]

# Per-axis units and a plain-language statement of what a HIGHER value means.
# This keeps the chart honest about direction (we never flip the numbers).
AXIS_META = {
    "Daily Usage":     {"unit": "hours/day",     "higherMeans": "more time on social media"},
    "Academic Impact": {"unit": "% reporting Yes", "higherMeans": "more students report academics are affected"},
    "Sleep Hours":     {"unit": "hours/night",    "higherMeans": "more sleep (generally healthier)"},
    "Mental Health":   {"unit": "score 0-10",     "higherMeans": "better self-reported mental health"},
    "Conflicts":       {"unit": "avg conflicts",  "higherMeans": "more conflicts over social media"},
    "Addiction Score": {"unit": "score 0-10",     "higherMeans": "higher self-reported addiction"},
}


def load_rows(path):
    """Read the CSV and confirm every required column is actually present."""
    if not os.path.exists(path):
        raise SystemExit(
            f"ERROR: raw dataset not found at:\n  {path}\n"
            f"Add 'Students Social Media Addiction.csv' to data/raw/ and re-run."
        )
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        missing = [c for c in REQUIRED_COLS if c not in reader.fieldnames]
        if missing:
            raise SystemExit(
                f"ERROR: the CSV is missing expected column(s): {missing}\n"
                f"Found columns: {reader.fieldnames}"
            )
        return list(reader)


def main():
    rows = load_rows(RAW_CSV)
    total = len(rows)

    # Group rows by platform.
    by_platform = defaultdict(list)
    for r in rows:
        by_platform[r[PLATFORM_COL].strip()].append(r)

    # --- Pass 1: compute raw per-platform values ---------------------------
    # raw[platform][axis] = raw average (or % for Academic Impact)
    raw = {}
    relationship = {}   # platform -> most common relationship status (+ share)
    counts = {}         # platform -> sample size n
    for platform, prows in by_platform.items():
        counts[platform] = len(prows)
        axis_values = {}

        for axis, col in NUMERIC_COLS.items():
            nums = [float(p[col]) for p in prows]
            axis_values[axis] = round(sum(nums) / len(nums), 2)

        # Academic Impact = percent of rows answering "Yes" (categorical summary).
        yes = sum(1 for p in prows if p[ACADEMIC_COL].strip().lower() == "yes")
        axis_values["Academic Impact"] = round(100.0 * yes / len(prows), 1)

        raw[platform] = axis_values

        # Relationship status: most common category, never averaged.
        rel_counter = Counter(p[RELATIONSHIP_COL].strip() for p in prows)
        top_status, top_n = rel_counter.most_common(1)[0]
        relationship[platform] = {
            "mostCommon": top_status,
            "share": round(100.0 * top_n / len(prows), 1),
            "breakdown": dict(rel_counter),
        }

    # --- Pass 2: min-max domains across platform averages ------------------
    # For each axis, find the min and max platform-average so we can scale 0..1.
    domains = {}
    for axis in AXIS_ORDER:
        vals = [raw[p][axis] for p in raw]
        domains[axis] = {"min": min(vals), "max": max(vals)}

    def normalize(axis, value):
        lo, hi = domains[axis]["min"], domains[axis]["max"]
        if hi == lo:            # all platforms equal -> avoid divide-by-zero
            return 0.5
        return round((value - lo) / (hi - lo), 3)

    # --- Build output, sorted by sample size (most data first) -------------
    platforms_out = []
    for platform in sorted(raw, key=lambda p: counts[p], reverse=True):
        metrics = []
        for axis in AXIS_ORDER:
            metrics.append({
                "name": axis,
                "rawValue": raw[platform][axis],
                "normalizedValue": normalize(axis, raw[platform][axis]),
                "unit": AXIS_META[axis]["unit"],
                "higherMeans": AXIS_META[axis]["higherMeans"],
            })
        rel = relationship[platform]
        platforms_out.append({
            "platform": platform,
            "n": counts[platform],
            "metrics": metrics,
            "mostCommonRelationship": rel["mostCommon"],
            "relationshipSummary": f"Most common: {rel['mostCommon']} ({rel['share']}%)",
            "relationshipBreakdown": rel["breakdown"],
        })

    output = {
        "meta": {
            "source": "data/raw/Students Social Media Addiction.csv",
            "totalRespondents": total,
            "groupedBy": PLATFORM_COL,
            "axisOrder": AXIS_ORDER,
            "normalization": (
                "min-max across platform averages: 0 = lowest-average platform, "
                "1 = highest-average platform for that metric in this dataset. "
                "Raw averages are preserved per metric for the details panel."
            ),
            "normalizationDomains": domains,
            "honesty": (
                "Associations in this dataset only, not causation. Axis directions "
                "are never flipped; 'higherMeans' states what a higher value means. "
                "Some platforms have small sample sizes (see each platform's 'n')."
            ),
        },
        "platforms": platforms_out,
    }

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    # Console summary so the run is transparent.
    print(f"Read {total} rows from {os.path.relpath(RAW_CSV, REPO_ROOT)}")
    print(f"Found {len(platforms_out)} platforms.")
    for p in platforms_out:
        print(f"  {p['platform']:<10} n={p['n']:<4} "
              f"usage={p['metrics'][0]['rawValue']}h  "
              f"acad%={p['metrics'][1]['rawValue']}  "
              f"sleep={p['metrics'][2]['rawValue']}h  "
              f"rel={p['mostCommonRelationship']}")
    print(f"Wrote {os.path.relpath(OUT_JSON, REPO_ROOT)}")


if __name__ == "__main__":
    main()
