#!/usr/bin/env python3
import argparse
import json
import os
import subprocess
import sys
from typing import List, Dict


def parse_args():
    parser = argparse.ArgumentParser(description="Inheritance share calculator")
    parser.add_argument("--framework", required=True, choices=["islamic", "civil-law", "common-law"])
    parser.add_argument("--beneficiaries", type=str, default="")
    parser.add_argument("--system", type=str, default="french")
    parser.add_argument("--children", type=int, default=0)
    parser.add_argument("--spouse", type=int, default=0)
    parser.add_argument("--parents", type=int, default=0)
    parser.add_argument("--args", nargs="*", default=[])
    return parser.parse_args()


def parse_beneficiaries(raw: str) -> List[Dict]:
    if not raw:
        return []
    return json.loads(raw)


def validate_percentages(beneficiaries: List[Dict]) -> None:
    total = sum(b.get("percentage", 0) for b in beneficiaries)
    if round(total, 6) != 100:
        raise ValueError("Beneficiary shares must sum to 100")


def script_path(name: str) -> str:
    return os.path.join(os.path.dirname(__file__), name)


def run_islamic(extra_args: List[str]) -> Dict:
    cmd = [sys.executable, script_path("islamic-faraid.py")] + extra_args
    result = subprocess.check_output(cmd)
    return json.loads(result)


def run_civil(system: str, children: int, spouse: int, parents: int) -> Dict:
    cmd = [
        sys.executable,
        script_path("civil-law-legitime.py"),
        "--system",
        system,
        "--children",
        str(children),
        "--spouse",
        str(spouse),
        "--parents",
        str(parents),
    ]
    result = subprocess.check_output(cmd)
    return json.loads(result)


def main() -> None:
    args = parse_args()
    if args.framework == "islamic":
        output = run_islamic(args.args)
    elif args.framework == "civil-law":
        output = run_civil(args.system, args.children, args.spouse, args.parents)
    else:
        beneficiaries = parse_beneficiaries(args.beneficiaries)
        validate_percentages(beneficiaries)
        output = {"shares": beneficiaries, "total": 100}
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
#!/usr/bin/env python3
"""
HEIR share calculator.

Supports simplified calculations for:
- Islamic Mirath (fixed shares + residue)
- Civil law forced heirship (reserved portion)
- Custom distributions (validation)
"""

import argparse
import json
from typing import Dict, List, Tuple


def validate_total(shares: Dict[str, float]) -> Tuple[bool, float]:
    total = sum(shares.values())
    return abs(total - 100.0) < 0.01, total


def islamic_mirath(spouse: str, sons: int, daughters: int, parents: int) -> Dict[str, float]:
    shares: Dict[str, float] = {}
    fixed_total = 0.0

    if spouse == "wife":
        spouse_share = 12.5 if (sons + daughters) > 0 else 25.0
        shares["spouse"] = spouse_share
        fixed_total += spouse_share
    elif spouse == "husband":
        spouse_share = 25.0 if (sons + daughters) > 0 else 50.0
        shares["spouse"] = spouse_share
        fixed_total += spouse_share

    if parents >= 1:
        shares["father"] = 16.6667 if (sons + daughters) > 0 else 0.0
        if shares["father"] > 0:
            fixed_total += shares["father"]
    if parents >= 2:
        shares["mother"] = 16.6667 if (sons + daughters) > 0 else 0.0
        if shares["mother"] > 0:
            fixed_total += shares["mother"]

    residue = max(0.0, 100.0 - fixed_total)
    total_units = sons * 2 + daughters * 1

    if total_units > 0:
        unit_share = residue / total_units
        if sons > 0:
            shares["sons"] = unit_share * 2 * sons
        if daughters > 0:
            shares["daughters"] = unit_share * daughters
    else:
        if residue > 0.0:
            shares["residue"] = residue

    return shares


def civil_forced_heirship(spouse: bool, children: int, reserved_fraction: float) -> Dict[str, float]:
    reserved_fraction = max(0.0, min(1.0, reserved_fraction))
    reserved_pool = 100.0 * reserved_fraction
    free_pool = 100.0 - reserved_pool
    shares: Dict[str, float] = {}

    heirs = children + (1 if spouse else 0)
    if heirs > 0:
        per_heir = reserved_pool / heirs
        if spouse:
            shares["spouse_reserved"] = per_heir
        if children > 0:
            shares["children_reserved"] = per_heir * children
    else:
        shares["reserved_unallocated"] = reserved_pool

    shares["free_portion"] = free_pool
    return shares


def custom_distribution(entries: List[str]) -> Dict[str, float]:
    shares: Dict[str, float] = {}
    for entry in entries:
        name, value = entry.split("=", 1)
        shares[name.strip()] = float(value.strip())
    return shares


def main() -> None:
    parser = argparse.ArgumentParser(description="HEIR inheritance share calculator")
    parser.add_argument("--framework", choices=["islamic", "civil", "custom"], required=True)
    parser.add_argument("--spouse", choices=["none", "wife", "husband"], default="none")
    parser.add_argument("--sons", type=int, default=0)
    parser.add_argument("--daughters", type=int, default=0)
    parser.add_argument("--parents", type=int, default=0)
    parser.add_argument("--spouse-present", action="store_true")
    parser.add_argument("--children", type=int, default=0)
    parser.add_argument("--reserved-fraction", type=float, default=0.5)
    parser.add_argument("--custom", nargs="*", default=[])
    args = parser.parse_args()

    if args.framework == "islamic":
        shares = islamic_mirath(args.spouse, args.sons, args.daughters, args.parents)
    elif args.framework == "civil":
        shares = civil_forced_heirship(args.spouse_present, args.children, args.reserved_fraction)
    else:
        shares = custom_distribution(args.custom)

    valid, total = validate_total(shares)
    result = {
        "framework": args.framework,
        "shares": shares,
        "total": round(total, 4),
        "valid": valid,
        "notes": "This calculator provides simplified guidance. Validate with local counsel.",
    }
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
