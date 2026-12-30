"""Robust anomaly helpers for SP4.

Median/MAD robust Z-scores and IQR bounds. With only 8 annual observations these
are descriptive flags, not confirmatory tests — callers must communicate that.
"""
from __future__ import annotations
import numpy as np

ANOMALY_Z = 3.5  # |robust Z| threshold for flagging


def robust_z(x, distribution) -> float | None:
    dist = np.asarray([d for d in distribution if d is not None], float)
    if dist.size < 3 or x is None:
        return None
    med = np.median(dist)
    mad = np.median(np.abs(dist - med))
    if mad == 0:
        return None
    return float(0.6745 * (x - med) / mad)


def iqr_bounds(distribution, k: float = 1.5):
    dist = np.asarray([d for d in distribution if d is not None], float)
    if dist.size < 4:
        return None, None
    q1, q3 = np.percentile(dist, [25, 75])
    iqr = q3 - q1
    return float(q1 - k * iqr), float(q3 + k * iqr)
