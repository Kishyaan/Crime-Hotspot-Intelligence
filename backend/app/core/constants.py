"""Shared constants: crime-type metadata, period definitions, district aliases."""
from __future__ import annotations

# Study-period definitions for the MCO investigation (SP3)
PERIODS = {"pre": (2016, 2019), "mco": (2020, 2021), "post": (2022, 2023)}

# Transparent district alias map: standardised_name -> [source spellings].
# The only cleaning transformation applied to the source data.
ALIASES = {
    "Bandar Baharu":     ["Bandar Baharu", "Bandar Bharu"],        # Kedah
    "Cameron Highlands": ["Cameron Highlands", "Cameron Highland"], # Pahang
    "Sungai Buloh":      ["Sungai Buloh", "Sg. Buloh"],            # Selangor
}
SOURCE_TO_STD = {src: std for std, srcs in ALIASES.items() for src in srcs}

# Consistent crime-type label + category mapping, used across the whole app.
TYPE_META = {
    "causing_injury":           ("Causing injury", "assault"),
    "murder":                   ("Murder", "assault"),
    "rape":                     ("Rape", "assault"),
    "robbery_gang_armed":       ("Gang robbery (armed)", "assault"),
    "robbery_gang_unarmed":     ("Gang robbery (unarmed)", "assault"),
    "robbery_solo_armed":       ("Solo robbery (armed)", "assault"),
    "robbery_solo_unarmed":     ("Solo robbery (unarmed)", "assault"),
    "break_in":                 ("Break-in", "property"),
    "theft_other":              ("Other theft", "property"),
    "theft_vehicle_lorry":      ("Lorry theft", "property"),
    "theft_vehicle_motorcar":   ("Car theft", "property"),
    "theft_vehicle_motorcycle": ("Motorcycle theft", "property"),
}
SUBTYPES = list(TYPE_META.keys())
YEARS = list(range(2016, 2024))
