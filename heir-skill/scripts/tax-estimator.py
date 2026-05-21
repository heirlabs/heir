#!/usr/bin/env python3
import argparse
import json
import os
from typing import Dict, Any


def parse_args():
    parser = argparse.ArgumentParser(description="Simple inheritance tax estimator")
    parser.add_argument("--estate", type=float, required=True)
    parser.add_argument("--country", type=str, default="")
    parser.add_argument("--rate", type=float, default=None, help="Flat tax rate as decimal (0.2 = 20%)")
    parser.add_argument("--threshold", type=float, default=0.0)
    return parser.parse_args()


def load_rates(path: str) -> Dict[str, Any]:
    if not os.path.exists(path):
        return {}
    with open(path, "r", encoding="utf-8") as handle:
        data = json.load(handle)
        if isinstance(data, dict) and "rates" in data:
            return data.get("rates", {})
        return data


def main() -> None:
    args = parse_args()
    data_path = os.path.join(os.path.dirname(__file__), "..", "data", "tax-rates.json")
    rates = load_rates(data_path)

    rate = args.rate
    threshold = args.threshold

    if rate is None and args.country:
        record = rates.get(args.country.lower())
        if record:
            rate = record.get("rate")
            threshold = record.get("threshold", 0.0)

    if rate is None:
        raise SystemExit("Provide --rate or ensure tax-rates.json includes the country.")

    taxable = max(0.0, args.estate - threshold)
    tax = taxable * rate
    output = {
        "estate": args.estate,
        "country": args.country or None,
        "rate": rate,
        "threshold": threshold,
        "taxable": taxable,
        "estimatedTax": tax,
    }
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
