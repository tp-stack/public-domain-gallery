import asyncio
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Any

from curator_agent import CuratorAgent
from content_agent import ContentAgent
from compliance_agent import ComplianceAgent
from designer_agent import DesignerAgent

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(message)s")
logger = logging.getLogger("Orchestrator")


class Orchestrator:
    def __init__(self, output_path: str = "../data"):
        self.output_path = Path(output_path)
        self.output_path.mkdir(parents=True, exist_ok=True)

        self.curator = CuratorAgent()
        self.content = ContentAgent()
        self.compliance = ComplianceAgent()
        self.designer = DesignerAgent()

        self.pipeline_log: list[dict] = []

    async def run(self):
        logger.info("Starting Virtual Gallery Agent Pipeline")

        logger.info("Step 1/4 — Curator Agent selecting artworks...")
        raw_artworks = await self.curator.select_artworks()
        self._log_step("curator_select", len(raw_artworks))
        logger.info(f"Curator selected {len(raw_artworks)} artworks")

        logger.info("Step 2/4 — Compliance Agent verifying copyright...")
        verified = []
        for artwork in raw_artworks:
            result = await self.compliance.verify(artwork)
            if result["public_domain"]:
                verified.append({**artwork, "compliance": result})
            else:
                logger.warning(f"Rejected: {artwork['title']} — {result['reason']}")
        self._log_step("compliance_verify", len(verified))
        logger.info(f"{len(verified)} artworks passed compliance")

        logger.info("Step 3/4 — Content Agent writing descriptions...")
        enriched = []
        for artwork in verified:
            enriched_artwork = await self.content.enrich(artwork)
            enriched.append(enriched_artwork)
        self._log_step("content_enrich", len(enriched))

        logger.info("Step 4/4 — Designer Agent arranging gallery...")
        gallery = await self.designer.arrange(enriched)
        self._log_step("designer_arrange", gallery["rooms"])

        final = {
            "gallery": gallery,
            "artworks": enriched,
            "pipeline_log": self.pipeline_log,
            "generated_at": datetime.utcnow().isoformat(),
        }

        out_file = self.output_path / "artworks.json"
        with open(out_file, "w", encoding="utf-8") as f:
            json.dump(final, f, indent=2, ensure_ascii=False)

        logger.info(f"Pipeline complete — {len(enriched)} artworks saved to {out_file}")
        return final

    def _log_step(self, step: str, detail: Any):
        self.pipeline_log.append({
            "step": step,
            "detail": detail,
            "timestamp": datetime.utcnow().isoformat(),
        })


if __name__ == "__main__":
    orch = Orchestrator()
    asyncio.run(orch.run())
