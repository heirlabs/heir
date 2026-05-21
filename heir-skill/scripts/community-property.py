#!/usr/bin/env python3
"""
Community Property Calculator

Calculates marital property division for community property states:
- California, Texas, Arizona, Nevada, New Mexico, Washington, Idaho, Louisiana, Wisconsin

Also supports:
- Quasi-community property
- Separate property identification
- Commingling analysis
"""

import argparse
import json
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Any
from enum import Enum


class PropertyType(Enum):
    COMMUNITY = "community"
    SEPARATE = "separate"
    QUASI_COMMUNITY = "quasi_community"
    COMMINGLED = "commingled"


class State(Enum):
    CALIFORNIA = "california"
    TEXAS = "texas"
    ARIZONA = "arizona"
    NEVADA = "nevada"
    NEW_MEXICO = "new_mexico"
    WASHINGTON = "washington"
    IDAHO = "idaho"
    LOUISIANA = "louisiana"
    WISCONSIN = "wisconsin"


@dataclass
class Asset:
    name: str
    value: float
    acquisition_date: str = ""
    acquisition_method: str = ""  # "purchase", "gift", "inheritance", "before_marriage"
    source_of_funds: str = ""  # "earnings", "separate", "mixed"
    titled_to: str = ""  # "husband", "wife", "joint", "trust"
    property_type: str = ""  # Override automatic classification
    
    def to_dict(self) -> Dict:
        return {
            "name": self.name,
            "value": self.value,
            "acquisition_date": self.acquisition_date,
            "acquisition_method": self.acquisition_method,
            "source_of_funds": self.source_of_funds,
            "titled_to": self.titled_to,
            "property_type": self.property_type,
        }


@dataclass
class Inputs:
    state: str = "california"
    marriage_date: str = ""
    death_date: str = ""
    decedent: str = "husband"  # or "wife"
    assets: List[Asset] = field(default_factory=list)
    debts: List[Asset] = field(default_factory=list)


def parse_args() -> Inputs:
    parser = argparse.ArgumentParser(
        description="Community property calculator"
    )
    
    parser.add_argument(
        "--state",
        type=str,
        default="california",
        choices=[s.value for s in State],
        help="Community property state"
    )
    parser.add_argument("--marriage-date", type=str, default="")
    parser.add_argument("--death-date", type=str, default="")
    parser.add_argument(
        "--decedent",
        type=str,
        default="husband",
        choices=["husband", "wife"]
    )
    parser.add_argument(
        "--assets-json",
        type=str,
        default="",
        help="JSON string of assets"
    )
    
    args = parser.parse_args()
    
    assets = []
    if args.assets_json:
        assets_data = json.loads(args.assets_json)
        assets = [Asset(**a) for a in assets_data.get("assets", [])]
    
    return Inputs(
        state=args.state,
        marriage_date=args.marriage_date,
        death_date=args.death_date,
        decedent=args.decedent,
        assets=assets,
    )


# =============================================================================
# Property Classification
# =============================================================================

def classify_property(asset: Asset, inputs: Inputs) -> PropertyType:
    """
    Classify an asset as community, separate, quasi-community, or commingled.
    """
    # User override
    if asset.property_type:
        return PropertyType(asset.property_type)
    
    # Inheritance or gift is separate property
    if asset.acquisition_method in ["gift", "inheritance"]:
        return PropertyType.SEPARATE
    
    # Acquired before marriage is separate (unless commingled)
    if asset.acquisition_method == "before_marriage":
        if asset.source_of_funds == "mixed":
            return PropertyType.COMMINGLED
        return PropertyType.SEPARATE
    
    # Property acquired during marriage with earnings is community
    if asset.source_of_funds == "earnings":
        return PropertyType.COMMUNITY
    
    # Property acquired with separate funds during marriage
    if asset.source_of_funds == "separate":
        return PropertyType.SEPARATE
    
    # Mixed source = commingled
    if asset.source_of_funds == "mixed":
        return PropertyType.COMMINGLED
    
    # Default: community (acquired during marriage with no other info)
    return PropertyType.COMMUNITY


def get_community_split(state: str) -> float:
    """
    Get the community property split for a state.
    All community property states use 50/50, but some have nuances.
    """
    # All community property states are 50/50
    return 0.5


def get_quasi_community_rules(state: str) -> Dict[str, Any]:
    """
    Get quasi-community property rules for a state.
    
    Quasi-community property: Property that would have been community
    property if acquired while domiciled in the state.
    """
    rules = {
        "california": {
            "recognized": True,
            "at_death": True,  # Treated as community at death
            "at_divorce": True,  # Treated as community at divorce
        },
        "arizona": {"recognized": False},
        "texas": {"recognized": False},
        "idaho": {"recognized": True, "at_death": True, "at_divorce": False},
        "washington": {"recognized": True, "at_death": True, "at_divorce": True},
        "nevada": {"recognized": False},
        "new_mexico": {"recognized": False},
        "louisiana": {"recognized": False},
        "wisconsin": {"recognized": True, "at_death": True, "at_divorce": True},
    }
    return rules.get(state, {"recognized": False})


# =============================================================================
# Calculation
# =============================================================================

def calculate_community_property(inputs: Inputs) -> Dict[str, Any]:
    """
    Calculate community property division at death of spouse.
    """
    result = {
        "state": inputs.state,
        "decedent": inputs.decedent,
        "survivor": "wife" if inputs.decedent == "husband" else "husband",
        "classification": [],
        "summary": {
            "community_property": 0.0,
            "decedent_separate": 0.0,
            "survivor_separate": 0.0,
            "quasi_community": 0.0,
            "commingled": 0.0,
        },
        "survivor_receives": {
            "community_share": 0.0,
            "own_separate": 0.0,
            "quasi_community_share": 0.0,
            "total": 0.0,
        },
        "decedent_estate": {
            "community_share": 0.0,
            "separate_property": 0.0,
            "quasi_community_share": 0.0,
            "total": 0.0,
        },
        "notes": []
    }
    
    survivor = result["survivor"]
    
    # Classify each asset
    for asset in inputs.assets:
        prop_type = classify_property(asset, inputs)
        
        classification = {
            "asset": asset.name,
            "value": asset.value,
            "type": prop_type.value,
            "titled_to": asset.titled_to,
        }
        result["classification"].append(classification)
        
        # Accumulate by type
        if prop_type == PropertyType.COMMUNITY:
            result["summary"]["community_property"] += asset.value
        elif prop_type == PropertyType.SEPARATE:
            if asset.titled_to == inputs.decedent or asset.titled_to == "":
                result["summary"]["decedent_separate"] += asset.value
            else:
                result["summary"]["survivor_separate"] += asset.value
        elif prop_type == PropertyType.QUASI_COMMUNITY:
            result["summary"]["quasi_community"] += asset.value
        elif prop_type == PropertyType.COMMINGLED:
            result["summary"]["commingled"] += asset.value
    
    # Calculate survivor's automatic share
    community_split = get_community_split(inputs.state)
    
    # Survivor automatically gets:
    # 1. Their half of community property
    # 2. Their own separate property
    result["survivor_receives"]["community_share"] = (
        result["summary"]["community_property"] * community_split
    )
    result["survivor_receives"]["own_separate"] = result["summary"]["survivor_separate"]
    
    # Quasi-community (if applicable)
    quasi_rules = get_quasi_community_rules(inputs.state)
    if quasi_rules.get("recognized") and quasi_rules.get("at_death"):
        result["survivor_receives"]["quasi_community_share"] = (
            result["summary"]["quasi_community"] * community_split
        )
        result["notes"].append(
            f"{inputs.state.title()} treats quasi-community property as community at death"
        )
    
    result["survivor_receives"]["total"] = sum([
        result["survivor_receives"]["community_share"],
        result["survivor_receives"]["own_separate"],
        result["survivor_receives"]["quasi_community_share"],
    ])
    
    # Calculate decedent's estate (what can be distributed by will)
    result["decedent_estate"]["community_share"] = (
        result["summary"]["community_property"] * community_split
    )
    result["decedent_estate"]["separate_property"] = result["summary"]["decedent_separate"]
    
    if quasi_rules.get("recognized") and quasi_rules.get("at_death"):
        result["decedent_estate"]["quasi_community_share"] = (
            result["summary"]["quasi_community"] * community_split
        )
    else:
        # If quasi-community not recognized, decedent owns all
        result["decedent_estate"]["quasi_community_share"] = (
            result["summary"]["quasi_community"]
        )
    
    result["decedent_estate"]["total"] = sum([
        result["decedent_estate"]["community_share"],
        result["decedent_estate"]["separate_property"],
        result["decedent_estate"]["quasi_community_share"],
    ])
    
    # Handle commingled property
    if result["summary"]["commingled"] > 0:
        result["notes"].append(
            f"Commingled property (${result['summary']['commingled']:,.2f}) requires tracing analysis"
        )
        # Default: treat as community
        commingled_half = result["summary"]["commingled"] * community_split
        result["survivor_receives"]["total"] += commingled_half
        result["decedent_estate"]["total"] += commingled_half
    
    # Add state-specific notes
    if inputs.state == "california":
        result["notes"].append(
            "California: Community property receives full step-up in basis at death"
        )
    elif inputs.state == "texas":
        result["notes"].append(
            "Texas: Surviving spouse has right to occupy homestead for life"
        )
    elif inputs.state == "louisiana":
        result["notes"].append(
            "Louisiana: Based on civil law; 'community' called 'acquets and gains'"
        )
    
    # Round all monetary values
    for key in result["summary"]:
        result["summary"][key] = round(result["summary"][key], 2)
    for key in result["survivor_receives"]:
        result["survivor_receives"][key] = round(result["survivor_receives"][key], 2)
    for key in result["decedent_estate"]:
        result["decedent_estate"][key] = round(result["decedent_estate"][key], 2)
    
    return result


def main() -> None:
    inputs = parse_args()
    result = calculate_community_property(inputs)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
