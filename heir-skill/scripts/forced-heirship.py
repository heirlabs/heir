#!/usr/bin/env python3
"""
Forced Heirship (Legitime) Calculator

Calculates reserved portions for forced heirs in civil law jurisdictions:
- French (réserve héréditaire)
- German (Pflichtteil)
- Spanish (legítima)
- Italian (legittima)
- Portuguese (legítima)
- Swiss
- And other civil law systems
"""

import argparse
import json
from dataclasses import dataclass
from typing import Dict, List, Optional, Any
from fractions import Fraction


# =============================================================================
# Legitime Rules by System
# =============================================================================

LEGITIME_SYSTEMS = {
    "french": {
        "name": "French (Réserve Héréditaire)",
        "reserve_heirs": ["children", "spouse"],
        "children_reserve": {
            1: Fraction(1, 2),    # 1 child: 1/2
            2: Fraction(2, 3),    # 2 children: 2/3
            3: Fraction(3, 4),    # 3+ children: 3/4
        },
        "spouse_reserve": Fraction(1, 4),  # Only if no children
        "spouse_with_children": "usufruct_or_quarter",
        "parents_reserve": Fraction(1, 4),  # Each parent: 1/8
        "notes": [
            "Spouse can choose between usufruct of entire estate or 1/4 ownership",
            "Parents only inherit if no children",
        ]
    },
    
    "german": {
        "name": "German (Pflichtteil)",
        "reserve_heirs": ["children", "spouse", "parents"],
        "children_reserve": Fraction(1, 2),  # Half of intestate share
        "spouse_reserve": Fraction(1, 2),    # Half of intestate share
        "parents_reserve": Fraction(1, 2),   # Half of intestate share
        "notes": [
            "Pflichtteil is monetary claim, not share of assets",
            "Can be satisfied in cash without transferring specific assets",
            "Disinherited heirs can still claim Pflichtteil",
        ]
    },
    
    "spanish": {
        "name": "Spanish (Legítima)",
        "reserve_heirs": ["children", "spouse", "parents"],
        "children_reserve": Fraction(2, 3),  # Legítima estricta + mejora
        "strict_legitime": Fraction(1, 3),   # Must be equal
        "mejora": Fraction(1, 3),            # Can favor some children
        "spouse_reserve": "usufruct_one_third",  # Usufruct of 1/3
        "parents_reserve": Fraction(1, 2),   # Only if no children
        "notes": [
            "Legítima consists of strict portion (equal) and mejora (can be unequal)",
            "Spouse gets usufruct, not ownership",
            "Regional variations exist (Catalonia, Basque, etc.)",
        ]
    },
    
    "italian": {
        "name": "Italian (Legittima)",
        "reserve_heirs": ["children", "spouse", "parents"],
        "children_and_spouse": {
            "1_child": {"spouse": Fraction(1, 3), "children": Fraction(1, 3)},
            "2_plus_children": {"spouse": Fraction(1, 4), "children": Fraction(1, 2)},
        },
        "spouse_only": Fraction(1, 2),
        "children_only": {
            1: Fraction(1, 2),
            2: Fraction(2, 3),
        },
        "parents_reserve": Fraction(1, 3),  # Only if no children
        "notes": [
            "Spouse always gets 'right of habitation' in family home",
            "Ascendants only inherit if no descendants",
        ]
    },
    
    "portuguese": {
        "name": "Portuguese (Legítima)",
        "reserve_heirs": ["children", "spouse", "parents"],
        "reserve_portion": Fraction(2, 3),  # 2/3 reserved
        "distribution": "equal_among_heirs",
        "notes": [
            "2/3 of estate is reserved portion",
            "Reserved heirs share equally within their class",
        ]
    },
    
    "swiss": {
        "name": "Swiss",
        "reserve_heirs": ["children", "spouse", "parents"],
        "children_reserve": Fraction(3, 4),  # 3/4 of intestate share
        "spouse_reserve": Fraction(1, 2),    # 1/2 of intestate share
        "parents_reserve": Fraction(1, 2),   # 1/2 of intestate share
        "notes": [
            "Reserve is fraction of intestate share, not of estate",
            "Surviving spouse gets life estate plus ownership share",
        ]
    },
    
    "brazilian": {
        "name": "Brazilian",
        "reserve_heirs": ["descendants", "ascendants"],
        "reserve_portion": Fraction(1, 2),  # 50% reserved
        "spouse_status": "not_forced_heir",  # But has usufruct rights
        "notes": [
            "Spouse has usufruct/right of residence but is not a 'forced heir'",
            "50% is the 'legítima' (reserved portion)",
        ]
    },
    
    "japanese": {
        "name": "Japanese",
        "reserve_heirs": ["children", "spouse", "parents"],
        "reserve_portion": Fraction(1, 2),  # General reserve
        "spouse_reserve": Fraction(1, 2),   # Of intestate share
        "children_reserve": Fraction(1, 2), # Of intestate share
        "lineal_ascendants_reserve": Fraction(1, 3),  # Of intestate share
        "notes": [
            "Reserve is 1/2 of intestate share for most heirs",
            "1/3 for lineal ascendants only",
        ]
    },
}


@dataclass
class Inputs:
    system: str = "french"
    estate_value: float = 0.0
    spouse_alive: bool = False
    children_count: int = 0
    parents_alive: int = 0  # 0, 1, or 2
    region: str = ""  # For systems with regional variations


def parse_args() -> Inputs:
    parser = argparse.ArgumentParser(
        description="Forced heirship (legitime) calculator"
    )
    
    parser.add_argument(
        "--system",
        type=str,
        default="french",
        choices=list(LEGITIME_SYSTEMS.keys()),
        help="Civil law system"
    )
    parser.add_argument("--estate-value", type=float, default=0.0)
    parser.add_argument("--spouse-alive", action="store_true")
    parser.add_argument("--children", type=int, default=0)
    parser.add_argument("--parents", type=int, default=0, choices=[0, 1, 2])
    parser.add_argument("--region", type=str, default="")
    
    args = parser.parse_args()
    
    return Inputs(
        system=args.system,
        estate_value=args.estate_value,
        spouse_alive=args.spouse_alive,
        children_count=args.children,
        parents_alive=args.parents,
        region=args.region,
    )


# =============================================================================
# Calculation Functions
# =============================================================================

def calculate_french(inputs: Inputs) -> Dict[str, Any]:
    """Calculate French réserve héréditaire."""
    result = {
        "reserve_portion": 0.0,
        "disposable_portion": 0.0,
        "heir_shares": {},
        "notes": []
    }
    
    # Children's reserve
    if inputs.children_count > 0:
        rules = LEGITIME_SYSTEMS["french"]["children_reserve"]
        if inputs.children_count == 1:
            reserve = rules[1]
        elif inputs.children_count == 2:
            reserve = rules[2]
        else:
            reserve = rules[3]
        
        result["reserve_portion"] = float(reserve)
        result["disposable_portion"] = 1 - float(reserve)
        
        # Each child gets equal share
        per_child = float(reserve) / inputs.children_count
        for i in range(inputs.children_count):
            result["heir_shares"][f"child_{i+1}"] = per_child
        
        # Spouse with children
        if inputs.spouse_alive:
            result["notes"].append(
                "Spouse can choose usufruct of entire estate OR 1/4 ownership"
            )
            result["heir_shares"]["spouse_option"] = "usufruct_or_quarter"
    
    elif inputs.spouse_alive:
        # Spouse only (no children)
        result["reserve_portion"] = 0.25
        result["disposable_portion"] = 0.75
        result["heir_shares"]["spouse"] = 0.25
    
    elif inputs.parents_alive > 0:
        # Parents (no spouse, no children)
        result["reserve_portion"] = 0.25
        result["disposable_portion"] = 0.75
        per_parent = 0.25 / inputs.parents_alive
        for i in range(inputs.parents_alive):
            result["heir_shares"][f"parent_{i+1}"] = per_parent
    
    else:
        # No forced heirs
        result["reserve_portion"] = 0.0
        result["disposable_portion"] = 1.0
    
    return result


def calculate_german(inputs: Inputs) -> Dict[str, Any]:
    """
    Calculate German Pflichtteil.
    
    Pflichtteil = 1/2 of intestate share (not of estate)
    """
    result = {
        "intestate_shares": {},
        "pflichtteil_claims": {},
        "total_pflichtteil": 0.0,
        "freely_disposable": 0.0,
        "notes": []
    }
    
    # First calculate intestate shares
    total_intestate_heirs = 0
    
    if inputs.children_count > 0:
        if inputs.spouse_alive:
            # Spouse + children
            spouse_intestate = Fraction(1, 4)  # Gütergemeinschaft
            children_intestate = Fraction(3, 4)
        else:
            # Children only
            spouse_intestate = Fraction(0)
            children_intestate = Fraction(1)
        
        result["intestate_shares"]["spouse"] = float(spouse_intestate)
        result["intestate_shares"]["children"] = float(children_intestate)
        
        # Pflichtteil = 1/2 of intestate share
        if inputs.spouse_alive:
            result["pflichtteil_claims"]["spouse"] = float(spouse_intestate / 2)
        
        per_child_intestate = children_intestate / inputs.children_count
        per_child_pflichtteil = per_child_intestate / 2
        
        for i in range(inputs.children_count):
            result["pflichtteil_claims"][f"child_{i+1}"] = float(per_child_pflichtteil)
    
    elif inputs.spouse_alive:
        # Spouse + parents
        if inputs.parents_alive > 0:
            result["intestate_shares"]["spouse"] = 0.5
            result["intestate_shares"]["parents"] = 0.5
            result["pflichtteil_claims"]["spouse"] = 0.25
            result["pflichtteil_claims"]["parents"] = 0.25
        else:
            # Spouse only
            result["intestate_shares"]["spouse"] = 1.0
            result["pflichtteil_claims"]["spouse"] = 0.5
    
    result["total_pflichtteil"] = sum(result["pflichtteil_claims"].values())
    result["freely_disposable"] = 1.0 - result["total_pflichtteil"]
    
    result["notes"].append(
        "Pflichtteil is monetary claim; heir can be excluded from specific assets"
    )
    
    return result


def calculate_spanish(inputs: Inputs) -> Dict[str, Any]:
    """Calculate Spanish legítima."""
    result = {
        "legitima_estricta": 0.0,
        "mejora": 0.0,
        "total_reserved": 0.0,
        "libre_disposicion": 0.0,
        "heir_shares": {},
        "notes": []
    }
    
    if inputs.children_count > 0:
        # 1/3 strict legítima (equal among children)
        # 1/3 mejora (can favor some children)
        # 1/3 free disposal
        
        result["legitima_estricta"] = 1/3
        result["mejora"] = 1/3
        result["total_reserved"] = 2/3
        result["libre_disposicion"] = 1/3
        
        per_child_strict = (1/3) / inputs.children_count
        for i in range(inputs.children_count):
            result["heir_shares"][f"child_{i+1}_minimum"] = per_child_strict
        
        result["notes"].append(
            "Mejora (1/3) can be distributed unequally among children"
        )
        
        if inputs.spouse_alive:
            result["heir_shares"]["spouse"] = "usufruct_of_mejora"
            result["notes"].append(
                "Surviving spouse gets usufruct of 1/3 (mejora portion)"
            )
    
    elif inputs.parents_alive > 0:
        result["total_reserved"] = 0.5
        result["libre_disposicion"] = 0.5
        
        per_parent = 0.5 / inputs.parents_alive
        for i in range(inputs.parents_alive):
            result["heir_shares"][f"parent_{i+1}"] = per_parent
        
        if inputs.spouse_alive:
            result["heir_shares"]["spouse"] = "usufruct_one_half"
    
    elif inputs.spouse_alive:
        result["total_reserved"] = 0.0
        result["libre_disposicion"] = 1.0
        result["heir_shares"]["spouse"] = "usufruct_two_thirds"
        result["notes"].append(
            "Spouse has usufruct rights but is not a forced heir without descendants/ascendants"
        )
    
    return result


def calculate_legitime(inputs: Inputs) -> Dict[str, Any]:
    """
    Main entry point for legitime calculation.
    """
    system = inputs.system
    system_info = LEGITIME_SYSTEMS.get(system, LEGITIME_SYSTEMS["french"])
    
    result = {
        "system": system_info["name"],
        "estate_value": inputs.estate_value,
        "calculation": {},
        "amounts": {},
        "summary": {
            "total_reserved": 0.0,
            "freely_disposable": 0.0,
        },
        "notes": system_info.get("notes", [])
    }
    
    # Calculate based on system
    if system == "french":
        calc = calculate_french(inputs)
    elif system == "german":
        calc = calculate_german(inputs)
    elif system == "spanish":
        calc = calculate_spanish(inputs)
    else:
        # Generic calculation for other systems
        calc = calculate_french(inputs)  # Default to French as base
    
    result["calculation"] = calc
    
    # Extract summary
    if "reserve_portion" in calc:
        result["summary"]["total_reserved"] = calc["reserve_portion"]
        result["summary"]["freely_disposable"] = calc["disposable_portion"]
    elif "total_reserved" in calc:
        result["summary"]["total_reserved"] = calc["total_reserved"]
        result["summary"]["freely_disposable"] = calc.get("libre_disposicion", 
                                                         calc.get("freely_disposable", 0))
    elif "total_pflichtteil" in calc:
        result["summary"]["total_reserved"] = calc["total_pflichtteil"]
        result["summary"]["freely_disposable"] = calc["freely_disposable"]
    
    # Calculate amounts if estate value provided
    if inputs.estate_value > 0:
        result["amounts"]["reserved_total"] = round(
            inputs.estate_value * result["summary"]["total_reserved"], 2
        )
        result["amounts"]["disposable_total"] = round(
            inputs.estate_value * result["summary"]["freely_disposable"], 2
        )
        
        # Individual heir amounts
        shares = calc.get("heir_shares", calc.get("pflichtteil_claims", {}))
        for heir, share in shares.items():
            if isinstance(share, (int, float)):
                result["amounts"][heir] = round(inputs.estate_value * share, 2)
    
    # Convert percentages for display
    result["summary"]["total_reserved_pct"] = round(
        result["summary"]["total_reserved"] * 100, 2
    )
    result["summary"]["freely_disposable_pct"] = round(
        result["summary"]["freely_disposable"] * 100, 2
    )
    
    return result


def main() -> None:
    inputs = parse_args()
    result = calculate_legitime(inputs)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
