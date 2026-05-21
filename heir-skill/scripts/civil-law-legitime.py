#!/usr/bin/env python3
import argparse
import json


def parse_args():
    parser = argparse.ArgumentParser(description="Civil law legitime calculator")
    parser.add_argument("--system", required=True, choices=["french", "german", "spanish", "italian"])
    parser.add_argument("--children", type=int, default=0)
    parser.add_argument("--spouse", type=int, default=0)
    parser.add_argument("--parents", type=int, default=0)
    return parser.parse_args()


def french_reserved(children: int) -> float:
    if children <= 0:
        return 0.0
    if children == 1:
        return 0.5
    if children == 2:
        return 2 / 3
    return 0.75


def german_pflichtteil(children: int, spouse: int, parents: int) -> float:
    # Pflichtteil is half of intestate share; this function returns total reserved portion.
    intestate_heirs = 0
    if children > 0:
        intestate_heirs += children
    elif parents > 0:
        intestate_heirs += parents
    if spouse > 0:
        intestate_heirs += 1
    if intestate_heirs == 0:
        return 0.0
    return 0.5  # simplified: total Pflichtteil roughly 1/2 of estate for forced heirs


def spanish_reserved(children: int, parents: int) -> float:
    if children > 0:
        return 2 / 3
    if parents > 0:
        return 0.5
    return 0.0


def italian_reserved(children: int, spouse: int) -> float:
    if children == 0 and spouse == 0:
        return 0.0
    if children == 1 and spouse == 0:
        return 0.5
    if children >= 2 and spouse == 0:
        return 2 / 3
    if children == 0 and spouse == 1:
        return 0.5
    if children >= 1 and spouse == 1:
        return 2 / 3
    return 0.0


def main() -> None:
    args = parse_args()
    if args.system == "french":
        reserved = french_reserved(args.children)
    elif args.system == "german":
        reserved = german_pflichtteil(args.children, args.spouse, args.parents)
    elif args.system == "spanish":
        reserved = spanish_reserved(args.children, args.parents)
    else:
        reserved = italian_reserved(args.children, args.spouse)

    output = {
        "system": args.system,
        "reservedPortion": round(reserved * 100, 2),
        "disposablePortion": round((1 - reserved) * 100, 2),
    }
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
