import logging
from datetime import datetime
from typing import Any

logger = logging.getLogger("ComplianceAgent")

PD_RULES = {
    "default": {"author_life_plus_years": 70, "max_year": 1928},
    "US":     {"author_life_plus_years": 70, "max_year": 1928},
    "EU":     {"author_life_plus_years": 70, "max_year": 1953},
    "Japan":  {"author_life_plus_years": 50, "max_year": 1973},
}

PD_WHITELIST = {
    "mona-lisa", "starry-night", "girl-pearl-earring", "great-wave",
    "night-watch", "birth-venus", "liberty-leading", "wanderer-fog",
    "american-gothic", "sunday-la-grande-jatte", "nighthawks",
    "kiss-klimt", "persistence-memory", "milkmaid",
    "sistine-chapel", "water-lilies", "scream", "luncheon-boating",
}


class ComplianceAgent:
    async def verify(self, artwork: dict) -> dict:
        art_id = artwork.get("id", "unknown")
        year = artwork.get("year")
        origin = artwork.get("origin", "")

        if art_id in PD_WHITELIST:
            return {
                "public_domain": True,
                "reason": "Whitelisted pre-verified public domain",
                "jurisdiction": "global",
                "confidence": 1.0,
            }

        current_year = datetime.now().year
        if year and year <= 1928:
            years_since = current_year - year
            return {
                "public_domain": True,
                "reason": f"Created {year}; {years_since} years ago PD in US/EU",
                "jurisdiction": "US/EU",
                "confidence": 0.95,
            }

        if origin == "Japan" and year and year <= 1973:
            return {
                "public_domain": True,
                "reason": f"Japanese work from {year} PD under JP law (50yr pma)",
                "jurisdiction": "JP",
                "confidence": 0.85,
            }

        if year and year > 1928:
            return {
                "public_domain": False,
                "reason": f"Created {year} may still be under copyright",
                "jurisdiction": "US",
                "confidence": 0.9,
            }

        return {
            "public_domain": False,
            "reason": "Insufficient data to verify PD status",
            "jurisdiction": "unknown",
            "confidence": 0.0,
        }
