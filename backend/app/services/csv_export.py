from __future__ import annotations

import csv
import io
from typing import Iterable

DANGEROUS_PREFIXES = ("=", "+", "-", "@", "\t", "\r", "\n")


def sanitize_csv_cell(value: object) -> str:
    """Neutralizes spreadsheet formula injection (CSV/Excel DDE & formula evaluation)."""
    if value is None:
        return ""
    text = str(value)
    stripped = text.lstrip(" ")
    if stripped and (stripped[0] in DANGEROUS_PREFIXES or text[0] in DANGEROUS_PREFIXES):
        return f"'{text}"
    return text


def build_safe_csv(headers: list[str], rows: Iterable[list[object]]) -> str:
    buffer = io.StringIO()
    writer = csv.writer(buffer, quoting=csv.QUOTE_MINIMAL)
    writer.writerow([sanitize_csv_cell(h) for h in headers])
    for row in rows:
        writer.writerow([sanitize_csv_cell(cell) for cell in row])
    return buffer.getvalue()
