#!/usr/bin/env python3
"""
Islamic Inheritance (Faraid) Calculator

Supports:
- Sunni schools: Hanafi, Shafi'i, Maliki, Hanbali
- Shia school: Ja'fari (Twelver)
- Awl (proportional reduction when shares exceed 100%)
- Radd (return of excess to eligible heirs)
- Wasiyyah (bequest) validation and deduction
- Blocking (Hajb) rules
"""

import argparse
import json
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple
from fractions import Fraction
from enum import Enum


class Madhab(Enum):
    HANAFI = "hanafi"
    SHAFI = "shafi"
    MALIKI = "maliki"
    HANBALI = "hanbali"
    JAFARI = "jafari"  # Shia Twelver


@dataclass
class Inputs:
    # Spouse
    husband: int = 0
    wives: int = 0
    
    # Descendants
    sons: int = 0
    daughters: int = 0
    grandsons: int = 0  # Sons of sons
    granddaughters: int = 0  # Daughters of sons
    
    # Ascendants
    father: int = 0
    mother: int = 0
    grandfather_paternal: int = 0  # Father's father
    grandmother_paternal: int = 0  # Father's mother
    grandmother_maternal: int = 0  # Mother's mother
    
    # Siblings
    full_brothers: int = 0
    full_sisters: int = 0
    half_brothers_paternal: int = 0  # Same father
    half_sisters_paternal: int = 0
    half_brothers_maternal: int = 0  # Same mother (uterine)
    half_sisters_maternal: int = 0
    
    # Uncles (for distant relatives)
    paternal_uncles: int = 0
    
    # Configuration
    madhab: str = "hanafi"
    include_spouse_in_radd: bool = False
    
    # Wasiyyah (bequest)
    wasiyyah_percentage: float = 0.0  # Percentage of estate (max 33.33%)
    wasiyyah_to_heir: bool = False  # If true, needs heir consent (Hanafi)
    
    # Estate value (optional, for monetary output)
    estate_value: float = 0.0


def parse_args() -> Inputs:
    parser = argparse.ArgumentParser(
        description="Islamic inheritance (Faraid) calculator with Sunni and Shia support"
    )
    
    # Spouse
    parser.add_argument("--husband", type=int, default=0)
    parser.add_argument("--wives", type=int, default=0, help="Number of wives (1-4)")
    
    # Descendants
    parser.add_argument("--sons", type=int, default=0)
    parser.add_argument("--daughters", type=int, default=0)
    parser.add_argument("--grandsons", type=int, default=0, help="Sons of sons")
    parser.add_argument("--granddaughters", type=int, default=0, help="Daughters of sons")
    
    # Ascendants
    parser.add_argument("--father", type=int, default=0)
    parser.add_argument("--mother", type=int, default=0)
    parser.add_argument("--grandfather-paternal", type=int, default=0)
    parser.add_argument("--grandmother-paternal", type=int, default=0)
    parser.add_argument("--grandmother-maternal", type=int, default=0)
    
    # Siblings
    parser.add_argument("--full-brothers", type=int, default=0)
    parser.add_argument("--full-sisters", type=int, default=0)
    parser.add_argument("--half-brothers-paternal", type=int, default=0)
    parser.add_argument("--half-sisters-paternal", type=int, default=0)
    parser.add_argument("--half-brothers-maternal", type=int, default=0)
    parser.add_argument("--half-sisters-maternal", type=int, default=0)
    
    # Uncles
    parser.add_argument("--paternal-uncles", type=int, default=0)
    
    # Configuration
    parser.add_argument(
        "--madhab", 
        type=str, 
        default="hanafi",
        choices=["hanafi", "shafi", "maliki", "hanbali", "jafari"],
        help="Islamic school of jurisprudence"
    )
    parser.add_argument("--include-spouse-in-radd", action="store_true")
    
    # Wasiyyah
    parser.add_argument(
        "--wasiyyah", 
        type=float, 
        default=0.0,
        help="Wasiyyah (bequest) percentage (max 33.33%)"
    )
    parser.add_argument("--wasiyyah-to-heir", action="store_true")
    
    # Estate value
    parser.add_argument("--estate-value", type=float, default=0.0)
    
    args = parser.parse_args()
    
    return Inputs(
        husband=args.husband,
        wives=min(args.wives, 4),  # Max 4 wives in Islam
        sons=args.sons,
        daughters=args.daughters,
        grandsons=args.grandsons,
        granddaughters=args.granddaughters,
        father=args.father,
        mother=args.mother,
        grandfather_paternal=args.grandfather_paternal,
        grandmother_paternal=args.grandmother_paternal,
        grandmother_maternal=args.grandmother_maternal,
        full_brothers=args.full_brothers,
        full_sisters=args.full_sisters,
        half_brothers_paternal=args.half_brothers_paternal,
        half_sisters_paternal=args.half_sisters_paternal,
        half_brothers_maternal=args.half_brothers_maternal,
        half_sisters_maternal=args.half_sisters_maternal,
        paternal_uncles=args.paternal_uncles,
        madhab=args.madhab.lower(),
        include_spouse_in_radd=args.include_spouse_in_radd,
        wasiyyah_percentage=min(args.wasiyyah, 33.33),  # Cap at 1/3
        wasiyyah_to_heir=args.wasiyyah_to_heir,
        estate_value=args.estate_value,
    )


# =============================================================================
# Helper Functions
# =============================================================================

def has_descendants(inputs: Inputs) -> bool:
    """Check if decedent has any descendants (children or grandchildren)."""
    return (inputs.sons + inputs.daughters + 
            inputs.grandsons + inputs.granddaughters) > 0


def has_children(inputs: Inputs) -> bool:
    """Check if decedent has direct children."""
    return inputs.sons + inputs.daughters > 0


def has_male_descendants(inputs: Inputs) -> bool:
    """Check if decedent has male descendants."""
    return inputs.sons + inputs.grandsons > 0


def has_multiple_siblings(inputs: Inputs) -> bool:
    """Check if decedent has two or more siblings."""
    total = (
        inputs.full_brothers + inputs.full_sisters +
        inputs.half_brothers_maternal + inputs.half_sisters_maternal +
        inputs.half_brothers_paternal + inputs.half_sisters_paternal
    )
    return total >= 2


def add_share(shares: Dict[str, Fraction], key: str, value: Fraction) -> None:
    """Add share to dictionary, accumulating if key exists."""
    if value <= 0:
        return
    shares[key] = shares.get(key, Fraction(0)) + value


def fraction_to_percentage(f: Fraction) -> float:
    """Convert fraction to percentage."""
    return float(f) * 100


# =============================================================================
# Blocking (Hajb) Rules
# =============================================================================

def apply_blocking_rules(inputs: Inputs) -> Inputs:
    """
    Apply blocking (Hajb) rules - some heirs are excluded by others.
    Returns modified inputs with blocked heirs set to 0.
    """
    blocked = Inputs(
        husband=inputs.husband,
        wives=inputs.wives,
        sons=inputs.sons,
        daughters=inputs.daughters,
        grandsons=inputs.grandsons,
        granddaughters=inputs.granddaughters,
        father=inputs.father,
        mother=inputs.mother,
        grandfather_paternal=inputs.grandfather_paternal,
        grandmother_paternal=inputs.grandmother_paternal,
        grandmother_maternal=inputs.grandmother_maternal,
        full_brothers=inputs.full_brothers,
        full_sisters=inputs.full_sisters,
        half_brothers_paternal=inputs.half_brothers_paternal,
        half_sisters_paternal=inputs.half_sisters_paternal,
        half_brothers_maternal=inputs.half_brothers_maternal,
        half_sisters_maternal=inputs.half_sisters_maternal,
        paternal_uncles=inputs.paternal_uncles,
        madhab=inputs.madhab,
        include_spouse_in_radd=inputs.include_spouse_in_radd,
        wasiyyah_percentage=inputs.wasiyyah_percentage,
        wasiyyah_to_heir=inputs.wasiyyah_to_heir,
        estate_value=inputs.estate_value,
    )
    
    # Grandchildren blocked by sons (in Sunni schools)
    if inputs.madhab != "jafari":
        if inputs.sons > 0:
            blocked.grandsons = 0
            blocked.granddaughters = 0
    
    # Grandfather blocked by father
    if inputs.father > 0:
        blocked.grandfather_paternal = 0
    
    # Grandmother blocked by mother
    if inputs.mother > 0:
        blocked.grandmother_paternal = 0
        blocked.grandmother_maternal = 0
    
    # Full brothers blocked by:
    # - Sons (descendants)
    # - Father
    # - (In some schools) Grandfather
    if inputs.sons > 0 or inputs.grandsons > 0 or inputs.father > 0:
        blocked.full_brothers = 0
        blocked.full_sisters = 0
    
    # Paternal half-siblings blocked by:
    # - Male descendants
    # - Father
    # - Full brothers (in Sunni)
    if (has_male_descendants(inputs) or inputs.father > 0 or 
        inputs.full_brothers > 0):
        blocked.half_brothers_paternal = 0
        blocked.half_sisters_paternal = 0
    
    # Maternal half-siblings blocked by:
    # - Any descendants
    # - Father
    # - Grandfather
    if has_descendants(inputs) or inputs.father > 0 or inputs.grandfather_paternal > 0:
        blocked.half_brothers_maternal = 0
        blocked.half_sisters_maternal = 0
    
    # Paternal uncles blocked by many
    if (has_descendants(inputs) or inputs.father > 0 or 
        inputs.grandfather_paternal > 0 or inputs.full_brothers > 0 or
        inputs.half_brothers_paternal > 0):
        blocked.paternal_uncles = 0
    
    return blocked


# =============================================================================
# Sunni Calculation
# =============================================================================

def calculate_sunni_fixed_shares(inputs: Inputs) -> Dict[str, Fraction]:
    """Calculate fixed shares (Fara'id) for Sunni schools."""
    shares: Dict[str, Fraction] = {}
    
    # ===== SPOUSE =====
    if inputs.husband == 1:
        if has_descendants(inputs):
            add_share(shares, "husband", Fraction(1, 4))
        else:
            add_share(shares, "husband", Fraction(1, 2))
    
    if inputs.wives > 0:
        if has_descendants(inputs):
            add_share(shares, "wives", Fraction(1, 8))
        else:
            add_share(shares, "wives", Fraction(1, 4))
    
    # ===== MOTHER =====
    if inputs.mother == 1:
        if has_descendants(inputs) or has_multiple_siblings(inputs):
            add_share(shares, "mother", Fraction(1, 6))
        else:
            # Special case: Spouse + Mother + Father only
            if (inputs.husband == 1 or inputs.wives > 0) and inputs.father == 1:
                # Mother gets 1/3 of remainder (Umariyyatan case)
                if inputs.madhab in ["hanafi", "hanbali"]:
                    add_share(shares, "mother", Fraction(1, 6))  # Will be adjusted
            else:
                add_share(shares, "mother", Fraction(1, 3))
    
    # ===== GRANDMOTHER =====
    grandmothers = inputs.grandmother_paternal + inputs.grandmother_maternal
    if grandmothers > 0 and inputs.mother == 0:
        add_share(shares, "grandmothers", Fraction(1, 6))
    
    # ===== FATHER (Fixed Share) =====
    if inputs.father == 1 and has_descendants(inputs):
        add_share(shares, "father", Fraction(1, 6))
    
    # ===== GRANDFATHER (Fixed Share) =====
    if (inputs.grandfather_paternal == 1 and inputs.father == 0 and 
        has_descendants(inputs)):
        add_share(shares, "grandfather", Fraction(1, 6))
    
    # ===== DAUGHTERS (only if no sons) =====
    if inputs.daughters > 0 and inputs.sons == 0:
        if inputs.daughters == 1:
            add_share(shares, "daughters", Fraction(1, 2))
        else:
            add_share(shares, "daughters", Fraction(2, 3))
    
    # ===== GRANDDAUGHTERS (only if no sons, no grandsons) =====
    if (inputs.granddaughters > 0 and inputs.sons == 0 and 
        inputs.grandsons == 0 and inputs.daughters == 0):
        if inputs.granddaughters == 1:
            add_share(shares, "granddaughters", Fraction(1, 2))
        else:
            add_share(shares, "granddaughters", Fraction(2, 3))
    # If one daughter exists, granddaughters get 1/6 to complete 2/3
    elif (inputs.granddaughters > 0 and inputs.sons == 0 and 
          inputs.grandsons == 0 and inputs.daughters == 1):
        add_share(shares, "granddaughters", Fraction(1, 6))
    
    # ===== FULL SISTERS (only if no descendants, no father, no full brothers) =====
    if (inputs.full_sisters > 0 and not has_descendants(inputs) and 
        inputs.father == 0 and inputs.full_brothers == 0):
        if inputs.full_sisters == 1:
            add_share(shares, "full_sisters", Fraction(1, 2))
        else:
            add_share(shares, "full_sisters", Fraction(2, 3))
    
    # ===== PATERNAL HALF-SISTERS =====
    if (inputs.half_sisters_paternal > 0 and not has_descendants(inputs) and 
        inputs.father == 0 and inputs.full_brothers == 0 and 
        inputs.full_sisters == 0 and inputs.half_brothers_paternal == 0):
        if inputs.half_sisters_paternal == 1:
            add_share(shares, "half_sisters_paternal", Fraction(1, 2))
        else:
            add_share(shares, "half_sisters_paternal", Fraction(2, 3))
    # If one full sister exists, paternal half-sisters get 1/6
    elif (inputs.half_sisters_paternal > 0 and not has_descendants(inputs) and 
          inputs.father == 0 and inputs.full_brothers == 0 and 
          inputs.full_sisters == 1):
        add_share(shares, "half_sisters_paternal", Fraction(1, 6))
    
    # ===== MATERNAL SIBLINGS (Uterine) =====
    if not has_descendants(inputs) and inputs.father == 0:
        maternal = inputs.half_brothers_maternal + inputs.half_sisters_maternal
        if maternal == 1:
            add_share(shares, "maternal_siblings", Fraction(1, 6))
        elif maternal > 1:
            add_share(shares, "maternal_siblings", Fraction(1, 3))
    
    return shares


def calculate_sunni_residuary(
    inputs: Inputs, 
    fixed_shares: Dict[str, Fraction]
) -> Dict[str, Fraction]:
    """Calculate residuary (Asaba) shares for Sunni schools."""
    total_fixed = sum(fixed_shares.values())
    residue = max(Fraction(0), Fraction(1) - total_fixed)
    
    if residue == Fraction(0):
        return {}
    
    residuary: Dict[str, Fraction] = {}
    
    # ===== SONS AND DAUGHTERS =====
    if inputs.sons + inputs.daughters > 0:
        # Sons get 2x daughters (Asaba bi-ghayrihi)
        units = inputs.sons * 2 + inputs.daughters
        if units > 0:
            son_share = residue * Fraction(inputs.sons * 2, units)
            daughter_share = residue * Fraction(inputs.daughters, units)
            if son_share > 0:
                add_share(residuary, "sons", son_share)
            if daughter_share > 0:
                add_share(residuary, "daughters", daughter_share)
        return residuary
    
    # ===== GRANDSONS AND GRANDDAUGHTERS =====
    if inputs.grandsons + inputs.granddaughters > 0:
        units = inputs.grandsons * 2 + inputs.granddaughters
        if units > 0:
            grandson_share = residue * Fraction(inputs.grandsons * 2, units)
            granddaughter_share = residue * Fraction(inputs.granddaughters, units)
            if grandson_share > 0:
                add_share(residuary, "grandsons", grandson_share)
            if granddaughter_share > 0:
                add_share(residuary, "granddaughters", granddaughter_share)
        return residuary
    
    # ===== FATHER (Residuary if no descendants) =====
    if inputs.father == 1 and not has_descendants(inputs):
        add_share(residuary, "father", residue)
        return residuary
    
    # ===== GRANDFATHER (Residuary if no father, no descendants) =====
    if inputs.grandfather_paternal == 1 and inputs.father == 0:
        # In Hanafi: Grandfather takes all residue
        # In Shafi/Maliki: Grandfather shares with siblings (complex)
        if inputs.madhab == "hanafi":
            add_share(residuary, "grandfather", residue)
            return residuary
        # For other madhabs, grandfather may share with siblings
        # (Simplified: grandfather takes residue)
        add_share(residuary, "grandfather", residue)
        return residuary
    
    # ===== FULL BROTHERS AND SISTERS =====
    if inputs.full_brothers + inputs.full_sisters > 0:
        units = inputs.full_brothers * 2 + inputs.full_sisters
        if units > 0:
            brother_share = residue * Fraction(inputs.full_brothers * 2, units)
            sister_share = residue * Fraction(inputs.full_sisters, units)
            if brother_share > 0:
                add_share(residuary, "full_brothers", brother_share)
            if sister_share > 0:
                add_share(residuary, "full_sisters", sister_share)
        return residuary
    
    # ===== PATERNAL HALF-SIBLINGS =====
    if inputs.half_brothers_paternal + inputs.half_sisters_paternal > 0:
        units = inputs.half_brothers_paternal * 2 + inputs.half_sisters_paternal
        if units > 0:
            brother_share = residue * Fraction(inputs.half_brothers_paternal * 2, units)
            sister_share = residue * Fraction(inputs.half_sisters_paternal, units)
            if brother_share > 0:
                add_share(residuary, "half_brothers_paternal", brother_share)
            if sister_share > 0:
                add_share(residuary, "half_sisters_paternal", sister_share)
        return residuary
    
    # ===== PATERNAL UNCLES =====
    if inputs.paternal_uncles > 0:
        uncle_share = residue / inputs.paternal_uncles
        add_share(residuary, "paternal_uncles", residue)
        return residuary
    
    return residuary


# =============================================================================
# Shia (Ja'fari) Calculation
# =============================================================================

def calculate_jafari_shares(inputs: Inputs) -> Dict[str, Fraction]:
    """
    Calculate shares according to Ja'fari (Twelver Shia) fiqh.
    
    Key differences from Sunni:
    1. Three classes of heirs (in order of priority)
    2. Uterine relatives can inherit
    3. Different blocking rules
    4. Radd always includes spouse
    """
    shares: Dict[str, Fraction] = {}
    
    # Class 1: Parents and Children (and their descendants)
    # Class 2: Grandparents and Siblings (and their descendants)
    # Class 3: Uncles and Aunts (and their descendants)
    
    # Check which class inherits
    class1_exists = (inputs.father + inputs.mother + inputs.sons + 
                     inputs.daughters + inputs.grandsons + 
                     inputs.granddaughters) > 0
    class2_exists = (inputs.grandfather_paternal + inputs.grandmother_paternal +
                     inputs.grandmother_maternal + inputs.full_brothers + 
                     inputs.full_sisters + inputs.half_brothers_paternal +
                     inputs.half_sisters_paternal + inputs.half_brothers_maternal +
                     inputs.half_sisters_maternal) > 0
    
    # ===== SPOUSE (Always inherits) =====
    if inputs.husband == 1:
        if has_descendants(inputs):
            add_share(shares, "husband", Fraction(1, 4))
        else:
            add_share(shares, "husband", Fraction(1, 2))
    
    if inputs.wives > 0:
        if has_descendants(inputs):
            add_share(shares, "wives", Fraction(1, 8))
        else:
            add_share(shares, "wives", Fraction(1, 4))
    
    # ===== CLASS 1: Parents and Children =====
    if class1_exists:
        remaining = Fraction(1) - sum(shares.values())
        
        # Mother
        if inputs.mother == 1:
            if has_children(inputs):
                add_share(shares, "mother", remaining * Fraction(1, 6))
            elif has_multiple_siblings(inputs):
                add_share(shares, "mother", remaining * Fraction(1, 6))
            else:
                add_share(shares, "mother", remaining * Fraction(1, 3))
        
        # Father
        if inputs.father == 1:
            if has_children(inputs):
                add_share(shares, "father", remaining * Fraction(1, 6))
            # Father also gets residue if no children
        
        # Children
        children_count = inputs.sons + inputs.daughters
        if children_count > 0:
            child_pool = remaining - shares.get("mother", Fraction(0)) - shares.get("father", Fraction(0))
            if inputs.father == 1 and not has_children(inputs):
                child_pool = Fraction(0)  # Father takes all
            
            units = inputs.sons * 2 + inputs.daughters
            if units > 0 and child_pool > 0:
                son_share = child_pool * Fraction(inputs.sons * 2, units)
                daughter_share = child_pool * Fraction(inputs.daughters, units)
                if son_share > 0:
                    add_share(shares, "sons", son_share)
                if daughter_share > 0:
                    add_share(shares, "daughters", daughter_share)
        elif inputs.father == 1 and inputs.mother == 0:
            # Father takes remainder
            father_remainder = remaining - shares.get("father", Fraction(0))
            add_share(shares, "father", father_remainder)
        
        return shares
    
    # ===== CLASS 2: Grandparents and Siblings =====
    if class2_exists and not class1_exists:
        remaining = Fraction(1) - sum(shares.values())
        
        # Grandparents
        grandparents = (inputs.grandfather_paternal + inputs.grandmother_paternal +
                       inputs.grandmother_maternal)
        if grandparents > 0:
            gp_share = remaining * Fraction(1, 3)
            add_share(shares, "grandparents", gp_share)
        
        # Siblings
        siblings = (inputs.full_brothers + inputs.full_sisters +
                   inputs.half_brothers_paternal + inputs.half_sisters_paternal +
                   inputs.half_brothers_maternal + inputs.half_sisters_maternal)
        if siblings > 0:
            sib_pool = remaining - shares.get("grandparents", Fraction(0))
            
            # Full siblings first
            full_units = inputs.full_brothers * 2 + inputs.full_sisters
            if full_units > 0:
                brother_share = sib_pool * Fraction(inputs.full_brothers * 2, full_units)
                sister_share = sib_pool * Fraction(inputs.full_sisters, full_units)
                if brother_share > 0:
                    add_share(shares, "full_brothers", brother_share)
                if sister_share > 0:
                    add_share(shares, "full_sisters", sister_share)
            else:
                # Paternal half-siblings
                pat_units = inputs.half_brothers_paternal * 2 + inputs.half_sisters_paternal
                if pat_units > 0:
                    brother_share = sib_pool * Fraction(inputs.half_brothers_paternal * 2, pat_units)
                    sister_share = sib_pool * Fraction(inputs.half_sisters_paternal, pat_units)
                    if brother_share > 0:
                        add_share(shares, "half_brothers_paternal", brother_share)
                    if sister_share > 0:
                        add_share(shares, "half_sisters_paternal", sister_share)
                else:
                    # Maternal half-siblings (equal shares in Jafari)
                    mat_count = inputs.half_brothers_maternal + inputs.half_sisters_maternal
                    if mat_count > 0:
                        per_person = sib_pool / mat_count
                        if inputs.half_brothers_maternal > 0:
                            add_share(shares, "half_brothers_maternal", 
                                     per_person * inputs.half_brothers_maternal)
                        if inputs.half_sisters_maternal > 0:
                            add_share(shares, "half_sisters_maternal",
                                     per_person * inputs.half_sisters_maternal)
        
        return shares
    
    # ===== CLASS 3: Uncles/Aunts (simplified) =====
    if inputs.paternal_uncles > 0:
        remaining = Fraction(1) - sum(shares.values())
        add_share(shares, "paternal_uncles", remaining)
    
    return shares


# =============================================================================
# Awl and Radd
# =============================================================================

def apply_awl(shares: Dict[str, Fraction]) -> Tuple[Dict[str, Fraction], bool]:
    """
    Apply Awl (proportional reduction) when total shares exceed 100%.
    Returns (adjusted_shares, awl_applied).
    """
    total = sum(shares.values())
    
    if total <= Fraction(1):
        return shares, False
    
    # Proportionally reduce all shares
    adjusted = {k: v / total for k, v in shares.items()}
    return adjusted, True


def apply_radd(
    shares: Dict[str, Fraction],
    include_spouse: bool,
    madhab: str
) -> Tuple[Dict[str, Fraction], bool]:
    """
    Apply Radd (return excess to heirs) when total shares < 100%.
    
    Different madhabs have different rules:
    - Hanafi: Radd to blood relatives only (not spouse)
    - Shafi: Similar to Hanafi
    - Jafari: Radd includes spouse
    
    Returns (adjusted_shares, radd_applied).
    """
    total = sum(shares.values())
    
    if total >= Fraction(1):
        return shares, False
    
    remainder = Fraction(1) - total
    
    # Determine eligible recipients
    if madhab == "jafari":
        # In Jafari, spouse participates in Radd
        eligible = shares.copy()
    elif include_spouse:
        # User explicitly requested spouse inclusion
        eligible = shares.copy()
    else:
        # Exclude spouse from Radd
        eligible = {k: v for k, v in shares.items() 
                   if k not in ("husband", "wives")}
    
    eligible_total = sum(eligible.values())
    
    if eligible_total == Fraction(0):
        return shares, False
    
    # Distribute remainder proportionally
    adjusted = shares.copy()
    for heir, share in eligible.items():
        proportion = share / eligible_total
        adjusted[heir] = share + (remainder * proportion)
    
    return adjusted, True


# =============================================================================
# Wasiyyah (Bequest) Validation
# =============================================================================

def validate_wasiyyah(
    percentage: float,
    to_heir: bool,
    madhab: str
) -> Dict:
    """
    Validate wasiyyah (bequest) according to Islamic rules.
    
    Rules:
    - Maximum 1/3 (33.33%) of estate
    - Cannot exceed estate value
    - Wasiyyah to heirs requires consent of other heirs (Sunni)
    - Wasiyyah executed before Faraid calculation
    """
    result = {
        "valid": True,
        "adjusted_percentage": percentage,
        "warnings": [],
        "errors": []
    }
    
    if percentage > 33.33:
        result["valid"] = False
        result["errors"].append(
            f"Wasiyyah cannot exceed 33.33% (1/3). Requested: {percentage}%"
        )
        result["adjusted_percentage"] = 33.33
    
    if percentage > 0 and to_heir:
        if madhab in ["hanafi", "shafi", "maliki", "hanbali"]:
            result["warnings"].append(
                "Wasiyyah to an heir requires consent of other heirs (Sunni view)"
            )
        # Jafari allows wasiyyah to heirs without consent
    
    return result


# =============================================================================
# Main Calculation Function
# =============================================================================

def calculate_faraid(inputs: Inputs) -> Dict:
    """
    Main entry point for Faraid calculation.
    
    Returns comprehensive result including:
    - Final shares
    - Awl/Radd application
    - Wasiyyah validation
    - Blocking information
    - Monetary amounts (if estate_value provided)
    """
    result = {
        "madhab": inputs.madhab,
        "wasiyyah": None,
        "blocking_applied": [],
        "calculation_method": "sunni" if inputs.madhab != "jafari" else "jafari",
        "awl_applied": False,
        "radd_applied": False,
        "shares": {},
        "shares_percentage": {},
        "amounts": {},
        "total_percentage": 0.0,
        "notes": []
    }
    
    # Step 1: Validate and apply wasiyyah
    if inputs.wasiyyah_percentage > 0:
        wasiyyah_result = validate_wasiyyah(
            inputs.wasiyyah_percentage,
            inputs.wasiyyah_to_heir,
            inputs.madhab
        )
        result["wasiyyah"] = {
            "requested": inputs.wasiyyah_percentage,
            "applied": wasiyyah_result["adjusted_percentage"],
            "valid": wasiyyah_result["valid"],
            "warnings": wasiyyah_result["warnings"],
            "errors": wasiyyah_result["errors"]
        }
        if wasiyyah_result["errors"]:
            result["notes"].extend(wasiyyah_result["errors"])
        if wasiyyah_result["warnings"]:
            result["notes"].extend(wasiyyah_result["warnings"])
    
    # Step 2: Apply blocking rules
    blocked_inputs = apply_blocking_rules(inputs)
    
    # Record blocking
    if blocked_inputs.grandsons != inputs.grandsons and inputs.grandsons > 0:
        result["blocking_applied"].append("Grandsons blocked by sons")
    if blocked_inputs.full_brothers != inputs.full_brothers and inputs.full_brothers > 0:
        result["blocking_applied"].append("Full brothers blocked by descendants/father")
    
    # Step 3: Calculate shares based on madhab
    if inputs.madhab == "jafari":
        shares = calculate_jafari_shares(blocked_inputs)
    else:
        fixed_shares = calculate_sunni_fixed_shares(blocked_inputs)
        residuary_shares = calculate_sunni_residuary(blocked_inputs, fixed_shares)
        
        # Combine fixed and residuary
        shares = fixed_shares.copy()
        for heir, share in residuary_shares.items():
            add_share(shares, heir, share)
    
    # Step 4: Apply Awl if needed
    shares, awl_applied = apply_awl(shares)
    result["awl_applied"] = awl_applied
    if awl_applied:
        result["notes"].append(
            "Awl applied: Fixed shares exceeded 100%, proportionally reduced"
        )
    
    # Step 5: Apply Radd if needed
    shares, radd_applied = apply_radd(
        shares,
        inputs.include_spouse_in_radd,
        inputs.madhab
    )
    result["radd_applied"] = radd_applied
    if radd_applied:
        result["notes"].append(
            "Radd applied: Excess returned to eligible heirs"
        )
    
    # Step 6: Adjust for wasiyyah
    if inputs.wasiyyah_percentage > 0:
        wasiyyah_factor = 1 - (inputs.wasiyyah_percentage / 100)
        shares = {k: v * Fraction(wasiyyah_factor).limit_denominator(1000) 
                 for k, v in shares.items()}
        # Add wasiyyah as separate entry
        shares["wasiyyah"] = Fraction(inputs.wasiyyah_percentage, 100)
    
    # Step 7: Format output
    result["shares"] = {k: str(v) for k, v in shares.items()}
    result["shares_percentage"] = {
        k: round(fraction_to_percentage(v), 4) 
        for k, v in shares.items()
    }
    result["total_percentage"] = round(
        sum(fraction_to_percentage(v) for v in shares.values()), 4
    )
    
    # Step 8: Calculate monetary amounts if estate value provided
    if inputs.estate_value > 0:
        result["amounts"] = {
            k: round(inputs.estate_value * float(v), 2)
            for k, v in shares.items()
        }
        result["estate_value"] = inputs.estate_value
    
    return result


def main() -> None:
    inputs = parse_args()
    result = calculate_faraid(inputs)
    print(json.dumps(result, indent=2, default=str))


if __name__ == "__main__":
    main()
