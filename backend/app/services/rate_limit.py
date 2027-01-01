from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from functools import wraps
from typing import Callable

from flask import current_app, request

from app.services.security import client_ip, error_response


class SlidingWindowRateLimiter:
    """Thread-safe sliding-window rate limiter suitable for single-process dev and per-worker burst protection.
    In multi-worker production deployments, pair with reverse-proxy or Redis-backed rate limiting (documented in docs/SECURITY.md).
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()

    def allow(self, key: str, max_requests: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry_after = max(1, int(bucket[0] + window_seconds - now) + 1)
                return False, retry_after
            bucket.append(now)
            return True, 0


rate_limiter = SlidingWindowRateLimiter()


def rate_limit(bucket: str, max_requests: int, window_seconds: int) -> Callable:
    def decorator(fn: Callable) -> Callable:
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if not current_app.config.get("RATE_LIMIT_ENABLED", True):
                return fn(*args, **kwargs)
            key = f"{bucket}:{client_ip()}:{request.endpoint or ''}"
            allowed, retry_after = rate_limiter.allow(key, max_requests, window_seconds)
            if not allowed:
                resp, status = error_response(
                    "rate_limited",
                    "Too many requests. Please wait a moment and try again.",
                    429,
                    {"retry_after_seconds": retry_after},
                )
                resp.headers["Retry-After"] = str(retry_after)
                return resp, status
            return fn(*args, **kwargs)

        return wrapper

    return decorator
