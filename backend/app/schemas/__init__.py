from __future__ import annotations

from flask import request
from pydantic import BaseModel, ValidationError


def parse_json_body(model_cls: type[BaseModel]) -> tuple[BaseModel | None, list[dict] | None]:
    raw = request.get_json(silent=True)
    if raw is None or not isinstance(raw, dict):
        return None, [{"field": "body", "message": "Request body must be a valid JSON object."}]
    try:
        parsed = model_cls.model_validate(raw)
        return parsed, None
    except ValidationError as exc:
        errors = []
        for err in exc.errors():
            field = ".".join(str(loc) for loc in err.get("loc", [])) or "body"
            errors.append({"field": field, "message": err.get("msg", "Invalid value.")})
        return None, errors
