import logging
import os
from logging.handlers import RotatingFileHandler

from app.config import settings


def configure_logging() -> None:
    """Configure app logging once for console and file output."""
    root_logger = logging.getLogger()
    if getattr(root_logger, "_job_vault_logging_configured", False):
        return

    log_level = getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)
    log_path = os.path.join(settings.LOG_DIR, "backend.log")
    formatter = logging.Formatter(
        "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
    )

    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)

    file_handler = RotatingFileHandler(
        log_path,
        maxBytes=2_000_000,
        backupCount=5,
        encoding="utf-8",
    )
    file_handler.setFormatter(formatter)

    root_logger.setLevel(log_level)
    root_logger.addHandler(console_handler)
    root_logger.addHandler(file_handler)
    root_logger._job_vault_logging_configured = True
