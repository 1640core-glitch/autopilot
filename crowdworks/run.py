import logging
import sys

import db
import scout
import evaluator
import notifier

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("run")


def _run_stage(name: str, func) -> bool:
    logger.info("stage start: %s", name)
    try:
        func()
        logger.info("stage done: %s", name)
        return True
    except Exception as e:
        logger.exception("stage failed: %s: %s", name, e)
        return False


def main() -> int:
    logger.info("pipeline start")
    try:
        db.init_db()
        logger.info("db initialized")
    except Exception as e:
        logger.exception("db.init_db failed: %s", e)
        return 1

    _run_stage("scout", scout.main)
    _run_stage("evaluator", evaluator.main)
    _run_stage("notifier", notifier.main)

    logger.info("pipeline end")
    return 0


if __name__ == "__main__":
    sys.exit(main())
