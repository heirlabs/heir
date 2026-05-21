#!/usr/bin/env python3
"""
US Federal Estate Tax Calculator

Calculates federal estate tax with:
- Current exemption amounts
- Portability election
- Marital deduction
- Charitable deduction
- GSTT calculations
- 2026 sunset projections
"""

import argparse
import json
from dataclasses import dataclass
from typing import Dict, List, Optional, Any
from datetime import datetime


# =============================================================================
# Tax Constants (2024)
# =============================================================================

# Federal estate tax exemption (lifetime gift + estate combined)
FEDERAL_EXEMPTION_2024 = 13_610_000

# Post-2025 sunset (projected, inflation-adjusted from $5M base)
FEDERAL_EXEMPTION_2026 = 6_500_000

# Estate tax rate (flat after exemption)
ESTATE_TAX_RATE = 0.40

# GST tax exemption (same as estate tax exemption)
GST_EXEMPTION_2024 = 13_610_000

# Annual exclusion
ANNUAL_EXCLUSION_2024 = 18_000


@dataclass
class Inputs:
    # Estate values
    gross_estate: float = 0.0
    debts: float = 0.0
    funeral_expenses: float = 0.0
    administration_expenses: float = 0.0
    
    # Deductions
    charitable_bequests: float = 0.0
    marital_deduction: float = 0.0  # Amount passing to spouse
    
    # Exemptions
    deceased_exemption_used: float = 0.0  # Prior lifetime gifts
    ported_exemption: float = 0.0  # From predeceased spouse
    
    # Prior gifts
    prior_taxable_gifts: float = 0.0
    gift_tax_paid: float = 0.0
    
    # Scenarios
    year: int = 2024
    use_sunset_exemption: bool = False
    
    # GST
    gst_transfers: float = 0.0
    gst_exemption_used: float = 0.0


def parse_args() -> Inputs:
    parser = argparse.ArgumentParser(
        description="US Federal Estate Tax Calculator"
    )
    
    # Estate
    parser.add_argument("--gross-estate", type=float, default=0.0)
    parser.add_argument("--debts", type=float, default=0.0)
    parser.add_argument("--funeral-expenses", type=float, default=0.0)
    parser.add_argument("--administration-expenses", type=float, default=0.0)
    
    # Deductions
    parser.add_argument("--charitable-bequests", type=float, default=0.0)
    parser.add_argument("--marital-deduction", type=float, default=0.0)
    
    # Exemptions
    parser.add_argument("--exemption-used", type=float, default=0.0)
    parser.add_argument("--ported-exemption", type=float, default=0.0)
    
    # Prior gifts
    parser.add_argument("--prior-taxable-gifts", type=float, default=0.0)
    parser.add_argument("--gift-tax-paid", type=float, default=0.0)
    
    # Scenarios
    parser.add_argument("--year", type=int, default=2024)
    parser.add_argument("--use-sunset", action="store_true")
    
    # GST
    parser.add_argument("--gst-transfers", type=float, default=0.0)
    parser.add_argument("--gst-exemption-used", type=float, default=0.0)
    
    args = parser.parse_args()
    
    return Inputs(
        gross_estate=args.gross_estate,
        debts=args.debts,
        funeral_expenses=args.funeral_expenses,
        administration_expenses=args.administration_expenses,
        charitable_bequests=args.charitable_bequests,
        marital_deduction=args.marital_deduction,
        deceased_exemption_used=args.exemption_used,
        ported_exemption=args.ported_exemption,
        prior_taxable_gifts=args.prior_taxable_gifts,
        gift_tax_paid=args.gift_tax_paid,
        year=args.year,
        use_sunset_exemption=args.use_sunset,
        gst_transfers=args.gst_transfers,
        gst_exemption_used=args.gst_exemption_used,
    )


# =============================================================================
# Tax Calculation
# =============================================================================

def get_exemption(year: int, use_sunset: bool = False) -> float:
    """Get applicable exemption amount."""
    if use_sunset or year >= 2026:
        return FEDERAL_EXEMPTION_2026
    return FEDERAL_EXEMPTION_2024


def calculate_estate_tax(inputs: Inputs) -> Dict[str, Any]:
    """
    Calculate federal estate tax.
    """
    result = {
        "year": inputs.year,
        "exemption_used": get_exemption(inputs.year, inputs.use_sunset_exemption),
        "calculation": {},
        "deductions": {},
        "exemptions": {},
        "tax_computation": {},
        "gst": {},
        "effective_rate": 0.0,
        "notes": []
    }
    
    # Step 1: Gross Estate
    result["calculation"]["gross_estate"] = inputs.gross_estate
    
    # Step 2: Deductions from gross estate
    total_deductions = (
        inputs.debts +
        inputs.funeral_expenses +
        inputs.administration_expenses
    )
    result["deductions"]["debts"] = inputs.debts
    result["deductions"]["funeral_expenses"] = inputs.funeral_expenses
    result["deductions"]["administration_expenses"] = inputs.administration_expenses
    result["deductions"]["total_estate_deductions"] = total_deductions
    
    # Step 3: Adjusted Gross Estate
    adjusted_gross_estate = inputs.gross_estate - total_deductions
    result["calculation"]["adjusted_gross_estate"] = adjusted_gross_estate
    
    # Step 4: Specific deductions
    result["deductions"]["marital_deduction"] = inputs.marital_deduction
    result["deductions"]["charitable_deduction"] = inputs.charitable_bequests
    
    # Step 5: Taxable Estate
    taxable_estate = max(0, adjusted_gross_estate - inputs.marital_deduction - inputs.charitable_bequests)
    result["calculation"]["taxable_estate"] = taxable_estate
    
    # Step 6: Add back lifetime taxable gifts
    tentative_tax_base = taxable_estate + inputs.prior_taxable_gifts
    result["calculation"]["prior_taxable_gifts"] = inputs.prior_taxable_gifts
    result["calculation"]["tentative_tax_base"] = tentative_tax_base
    
    # Step 7: Calculate tentative tax
    tentative_tax = tentative_tax_base * ESTATE_TAX_RATE
    result["tax_computation"]["tentative_tax"] = tentative_tax
    
    # Step 8: Calculate Unified Credit
    exemption = get_exemption(inputs.year, inputs.use_sunset_exemption)
    available_exemption = exemption - inputs.deceased_exemption_used
    
    # Add portability
    if inputs.ported_exemption > 0:
        available_exemption += inputs.ported_exemption
        result["notes"].append(
            f"Portability: ${inputs.ported_exemption:,.0f} ported from deceased spouse"
        )
    
    result["exemptions"]["base_exemption"] = exemption
    result["exemptions"]["exemption_used_in_life"] = inputs.deceased_exemption_used
    result["exemptions"]["ported_exemption"] = inputs.ported_exemption
    result["exemptions"]["total_available_exemption"] = available_exemption
    
    # Unified credit = Tax on exemption amount
    unified_credit = available_exemption * ESTATE_TAX_RATE
    result["tax_computation"]["unified_credit"] = unified_credit
    
    # Step 9: Subtract credit and prior gift tax
    tax_before_credits = tentative_tax - unified_credit
    result["tax_computation"]["tax_before_credits"] = max(0, tax_before_credits)
    
    # Credit for gift tax paid
    result["tax_computation"]["gift_tax_credit"] = inputs.gift_tax_paid
    
    # Step 10: Net Estate Tax
    net_estate_tax = max(0, tax_before_credits - inputs.gift_tax_paid)
    result["tax_computation"]["net_estate_tax"] = net_estate_tax
    
    # Effective rate
    if inputs.gross_estate > 0:
        result["effective_rate"] = (net_estate_tax / inputs.gross_estate) * 100
    
    # GST Tax (if applicable)
    if inputs.gst_transfers > 0:
        gst_exemption = GST_EXEMPTION_2024 - inputs.gst_exemption_used
        gst_taxable = max(0, inputs.gst_transfers - gst_exemption)
        gst_tax = gst_taxable * ESTATE_TAX_RATE
        
        result["gst"]["transfers"] = inputs.gst_transfers
        result["gst"]["exemption_available"] = gst_exemption
        result["gst"]["taxable_amount"] = gst_taxable
        result["gst"]["tax"] = gst_tax
        
        if gst_tax > 0:
            result["notes"].append(
                f"GST Tax: ${gst_tax:,.0f} on skip-person transfers"
            )
    
    # Sunset warning
    if inputs.year < 2026 and not inputs.use_sunset_exemption:
        result["notes"].append(
            "Warning: Exemption may decrease to ~$6.5M in 2026 if law sunsets"
        )
    
    # Add notes for significant items
    if inputs.marital_deduction > 0:
        result["notes"].append(
            f"Marital Deduction: ${inputs.marital_deduction:,.0f} passes to spouse tax-free"
        )
    
    if inputs.charitable_bequests > 0:
        result["notes"].append(
            f"Charitable Deduction: ${inputs.charitable_bequests:,.0f} reduces taxable estate"
        )
    
    # Round all monetary values
    for section in ["calculation", "deductions", "exemptions", "tax_computation", "gst"]:
        if section in result:
            for key, value in result[section].items():
                if isinstance(value, float):
                    result[section][key] = round(value, 2)
    
    result["effective_rate"] = round(result["effective_rate"], 2)
    
    return result


def compare_scenarios(inputs: Inputs) -> Dict[str, Any]:
    """
    Compare current law vs. sunset scenario.
    """
    # Current law
    current = calculate_estate_tax(inputs)
    
    # Sunset scenario
    sunset_inputs = Inputs(
        gross_estate=inputs.gross_estate,
        debts=inputs.debts,
        funeral_expenses=inputs.funeral_expenses,
        administration_expenses=inputs.administration_expenses,
        charitable_bequests=inputs.charitable_bequests,
        marital_deduction=inputs.marital_deduction,
        deceased_exemption_used=inputs.deceased_exemption_used,
        ported_exemption=inputs.ported_exemption,
        prior_taxable_gifts=inputs.prior_taxable_gifts,
        gift_tax_paid=inputs.gift_tax_paid,
        year=2026,
        use_sunset_exemption=True,
        gst_transfers=inputs.gst_transfers,
        gst_exemption_used=inputs.gst_exemption_used,
    )
    sunset = calculate_estate_tax(sunset_inputs)
    
    return {
        "current_law": current,
        "sunset_scenario": sunset,
        "difference": {
            "additional_tax": sunset["tax_computation"]["net_estate_tax"] - 
                            current["tax_computation"]["net_estate_tax"],
            "exemption_lost": current["exemptions"]["base_exemption"] - 
                            sunset["exemptions"]["base_exemption"]
        }
    }


def main() -> None:
    inputs = parse_args()
    result = calculate_estate_tax(inputs)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
