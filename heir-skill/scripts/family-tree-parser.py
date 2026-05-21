#!/usr/bin/env python3
import argparse
import json
import sys


def parse_args():
    parser = argparse.ArgumentParser(description="Family tree parser")
    parser.add_argument("--input", type=str, help="JSON string input")
    parser.add_argument("--file", type=str, help="Path to JSON file")
    return parser.parse_args()


def load_data(args) -> dict:
    if args.input:
        return json.loads(args.input)
    if args.file:
        with open(args.file, "r", encoding="utf-8") as handle:
            return json.load(handle)
    raise SystemExit("Provide --input or --file")


def normalize(data: dict) -> dict:
    counts = {}
    if "members" in data:
        for member in data["members"]:
            rel = member.get("relationship", "").lower().replace(" ", "_")
            counts[rel] = counts.get(rel, 0) + int(member.get("count", 1))
    if "relationships" in data:
        for rel, count in data["relationships"].items():
            key = rel.lower().replace(" ", "_")
            counts[key] = counts.get(key, 0) + int(count)
    return {"counts": counts}


def main() -> None:
    args = parse_args()
    data = load_data(args)
    normalized = normalize(data)
    print(json.dumps(normalized, indent=2))


if __name__ == "__main__":
    main()
