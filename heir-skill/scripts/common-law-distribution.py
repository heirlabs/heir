#!/usr/bin/env python3
"""
Common Law Inheritance Distribution Calculator

Supports:
- Per Stirpes distribution (by representation)
- Per Capita distribution (equal shares)
- Per Capita at Each Generation
- UPC (Uniform Probate Code) distribution
"""

import argparse
import json
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Any
from enum import Enum


class DistributionMethod(Enum):
    PER_STIRPES = "per_stirpes"
    PER_CAPITA = "per_capita"
    PER_CAPITA_EACH_GENERATION = "per_capita_each_generation"
    UPC = "upc"  # Uniform Probate Code (per capita at each generation)


@dataclass
class Person:
    name: str
    relationship: str
    alive: bool = True
    children: List["Person"] = field(default_factory=list)
    
    def __post_init__(self):
        if isinstance(self.children, list):
            self.children = [
                Person(**c) if isinstance(c, dict) else c 
                for c in self.children
            ]


@dataclass
class Inputs:
    method: str = "per_stirpes"
    estate_value: float = 0.0
    spouse_alive: bool = False
    spouse_share: float = 0.0  # Custom spouse share (0-100)
    children: List[Person] = field(default_factory=list)
    elective_share_state: str = ""  # For elective share calculation
    use_elective_share: bool = False


def parse_args() -> Inputs:
    parser = argparse.ArgumentParser(
        description="Common Law inheritance distribution calculator"
    )
    
    parser.add_argument(
        "--method",
        type=str,
        default="per_stirpes",
        choices=["per_stirpes", "per_capita", "per_capita_each_generation", "upc"],
        help="Distribution method"
    )
    parser.add_argument("--estate-value", type=float, default=0.0)
    parser.add_argument("--spouse-alive", action="store_true")
    parser.add_argument(
        "--spouse-share", 
        type=float, 
        default=0.0,
        help="Spouse share percentage (0-100). If 0, uses intestacy rules."
    )
    parser.add_argument(
        "--family-json",
        type=str,
        default="",
        help="JSON string of family tree"
    )
    parser.add_argument(
        "--elective-share-state",
        type=str,
        default="",
        help="US state for elective share calculation (e.g., 'new-york')"
    )
    parser.add_argument("--use-elective-share", action="store_true")
    
    args = parser.parse_args()
    
    children = []
    if args.family_json:
        family_data = json.loads(args.family_json)
        children = [Person(**c) for c in family_data.get("children", [])]
    
    return Inputs(
        method=args.method,
        estate_value=args.estate_value,
        spouse_alive=args.spouse_alive,
        spouse_share=args.spouse_share,
        children=children,
        elective_share_state=args.elective_share_state,
        use_elective_share=args.use_elective_share,
    )


# =============================================================================
# Elective Share by State
# =============================================================================

ELECTIVE_SHARES = {
    # UPC States (augmented estate approach)
    "alaska": 0.33,
    "colorado": 0.50,
    "hawaii": 0.50,
    "maine": 0.33,
    "montana": 0.33,
    "nebraska": 0.50,
    "new-jersey": 0.33,
    "new-mexico": 0.25,
    "north-dakota": 0.50,
    "south-dakota": 0.50,
    "utah": 0.33,
    
    # Non-UPC States (various approaches)
    "new-york": 0.33,  # Of net estate
    "florida": 0.30,  # Of elective estate
    "pennsylvania": 0.33,
    "ohio": 0.50,  # If no children
    "illinois": 0.33,
    "texas": 0.0,  # Community property state
    "california": 0.0,  # Community property state
    
    # Default
    "default": 0.33,
}


def get_elective_share(state: str) -> float:
    """Get elective share percentage for a state."""
    state_lower = state.lower().replace(" ", "-")
    return ELECTIVE_SHARES.get(state_lower, ELECTIVE_SHARES["default"])


# =============================================================================
# Distribution Methods
# =============================================================================

def distribute_per_stirpes(
    share: float,
    people: List[Person],
    results: Dict[str, float]
) -> None:
    """
    Per Stirpes ("by the roots") distribution.
    
    Each branch of the family receives an equal share, regardless of
    how many living descendants are in that branch.
    
    Example: Decedent has 3 children (A, B, C). A is deceased with 2 kids.
    - A's branch: 1/3 split between A's 2 kids = 1/6 each
    - B: 1/3
    - C: 1/3
    """
    if not people:
        return
    
    living = [p for p in people if p.alive]
    deceased_with_children = [p for p in people if not p.alive and p.children]
    
    # Count branches
    branch_count = len(living) + len(deceased_with_children)
    
    if branch_count == 0:
        return
    
    share_per_branch = share / branch_count
    
    # Living people get their share directly
    for person in living:
        results[person.name] = results.get(person.name, 0) + share_per_branch
    
    # Deceased with children: share passes to their children (recursively)
    for person in deceased_with_children:
        distribute_per_stirpes(share_per_branch, person.children, results)


def distribute_per_capita(
    share: float,
    people: List[Person],
    results: Dict[str, float]
) -> None:
    """
    Per Capita ("by the head") distribution.
    
    All living descendants at the first generation with living members
    share equally.
    
    Example: Decedent has 3 children (A, B, C). A is deceased with 2 kids.
    - B and C split the estate equally: 1/2 each
    - A's children get nothing (their parent predeceased)
    
    This is rarely used in practice.
    """
    if not people:
        return
    
    living = [p for p in people if p.alive]
    
    if living:
        # Distribute among living people at this level
        share_each = share / len(living)
        for person in living:
            results[person.name] = results.get(person.name, 0) + share_each
    else:
        # Move to next generation
        all_children = []
        for person in people:
            all_children.extend(person.children)
        
        if all_children:
            distribute_per_capita(share, all_children, results)


def distribute_per_capita_each_generation(
    share: float,
    people: List[Person],
    results: Dict[str, float]
) -> None:
    """
    Per Capita at Each Generation (UPC approach).
    
    1. Divide estate by number of living descendants + deceased-with-descendants
       at the first generation with living members
    2. Pool the shares of deceased members
    3. Repeat at next generation
    
    Example: Decedent has 3 children (A, B, C). A is deceased with 2 kids.
    - First: 3 shares (A, B, C) = 1/3 each
    - B gets 1/3, C gets 1/3
    - A's 1/3 goes to A's children equally: 1/6 each
    
    Similar to per stirpes but pools deceased shares at each generation.
    """
    if not people:
        return
    
    living = [p for p in people if p.alive]
    deceased_with_children = [p for p in people if not p.alive and p.children]
    
    if not living and not deceased_with_children:
        return
    
    # All people at this generation get an equal share initially
    total_count = len(living) + len(deceased_with_children)
    share_each = share / total_count
    
    # Living get their share
    for person in living:
        results[person.name] = results.get(person.name, 0) + share_each
    
    # Pool deceased shares for next generation
    deceased_pool = share_each * len(deceased_with_children)
    
    if deceased_pool > 0:
        # Gather all children of deceased
        next_gen = []
        for person in deceased_with_children:
            next_gen.extend(person.children)
        
        if next_gen:
            distribute_per_capita_each_generation(deceased_pool, next_gen, results)


def calculate_intestate_spouse_share(
    spouse_alive: bool,
    has_children: bool,
    children_all_from_marriage: bool = True
) -> float:
    """
    Calculate spouse's intestate share (typical common law rules).
    
    This varies by jurisdiction, but common patterns:
    - With children (all from this marriage): 1/3 to spouse
    - With children (some from prior): 1/2 of spouse's share or $X + 1/2
    - Without children: 100% to spouse (or share with parents)
    """
    if not spouse_alive:
        return 0.0
    
    if not has_children:
        return 1.0  # Spouse gets all
    
    if children_all_from_marriage:
        return 1/3  # Spouse gets 1/3
    else:
        return 1/2  # Spouse gets 1/2


# =============================================================================
# Main Calculation
# =============================================================================

def calculate_distribution(inputs: Inputs) -> Dict[str, Any]:
    """
    Main entry point for common law distribution calculation.
    """
    result = {
        "method": inputs.method,
        "distribution": {},
        "amounts": {},
        "spouse_share_percentage": 0.0,
        "descendants_share_percentage": 0.0,
        "total_percentage": 0.0,
        "notes": []
    }
    
    has_children = len(inputs.children) > 0
    
    # Step 1: Calculate spouse share
    if inputs.spouse_alive:
        if inputs.spouse_share > 0:
            # User-specified share
            spouse_pct = inputs.spouse_share / 100
            result["notes"].append(f"Using specified spouse share: {inputs.spouse_share}%")
        elif inputs.use_elective_share and inputs.elective_share_state:
            # Elective share
            spouse_pct = get_elective_share(inputs.elective_share_state)
            result["notes"].append(
                f"Using {inputs.elective_share_state} elective share: {spouse_pct*100}%"
            )
        else:
            # Intestate share
            spouse_pct = calculate_intestate_spouse_share(True, has_children)
            result["notes"].append(f"Using intestate spouse share: {spouse_pct*100}%")
        
        result["distribution"]["spouse"] = spouse_pct
        result["spouse_share_percentage"] = spouse_pct * 100
    else:
        spouse_pct = 0.0
    
    # Step 2: Calculate descendants share
    descendants_share = 1.0 - spouse_pct
    result["descendants_share_percentage"] = descendants_share * 100
    
    # Step 3: Distribute to descendants
    if has_children and descendants_share > 0:
        distribution_func = {
            "per_stirpes": distribute_per_stirpes,
            "per_capita": distribute_per_capita,
            "per_capita_each_generation": distribute_per_capita_each_generation,
            "upc": distribute_per_capita_each_generation,
        }.get(inputs.method, distribute_per_stirpes)
        
        descendant_results: Dict[str, float] = {}
        distribution_func(descendants_share, inputs.children, descendant_results)
        
        # Merge with spouse
        for name, share in descendant_results.items():
            result["distribution"][name] = share
    elif not has_children and not inputs.spouse_alive:
        # No spouse, no children - goes to parents, siblings, etc.
        result["notes"].append(
            "No spouse or children. Estate would pass to parents, then siblings."
        )
    
    # Step 4: Convert to percentages and amounts
    result["distribution"] = {
        k: round(v * 100, 4) for k, v in result["distribution"].items()
    }
    
    result["total_percentage"] = sum(result["distribution"].values())
    
    if inputs.estate_value > 0:
        result["amounts"] = {
            k: round(inputs.estate_value * v / 100, 2)
            for k, v in result["distribution"].items()
        }
        result["estate_value"] = inputs.estate_value
    
    return result


def main() -> None:
    inputs = parse_args()
    result = calculate_distribution(inputs)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
