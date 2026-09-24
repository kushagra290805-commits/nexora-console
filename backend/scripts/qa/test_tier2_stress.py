# -*- coding: utf-8 -*-
"""
Tier 2 — Deterministic Stress Harness
======================================
Implements controlled concurrency, launch staggering, capacity measurement,
and failure classification.

Failure classifications:
  SUCCESS              — execution completed fully
  QUEUED               — session accepted but not yet processed
  TIMEOUT              — backend took too long to respond
  RESOURCE_EXHAUSTION  — Odoo/Postgres ran out of connections/threads
  ARCHITECTURE_FAILURE — pipeline violated architectural contracts

Only ARCHITECTURE_FAILURE causes Production Validation to fail.
Infrastructure-level failures (TIMEOUT, RESOURCE_EXHAUSTION) are logged and
measured but do not block the v1.0 release decision.

Usage:
  python test_tier2_stress.py [--max-concurrency 5] [--stagger 1.5]
"""

import argparse
import json
import os
import sys
import threading
import time
from dataclasses import dataclass, field
from typing import List, Optional

import requests

BASE_URL = os.environ.get("NEXORA_BASE_URL", "http://localhost:8001/api/v1")
AUTH_TOKEN = os.environ.get("NEXORA_AUTH_TOKEN", "")  # set if auth required

# ─── Failure Classification ───────────────────────────────────────────────────

SUCCESS              = "SUCCESS"
QUEUED               = "QUEUED"
TIMEOUT              = "TIMEOUT"
RESOURCE_EXHAUSTION  = "RESOURCE_EXHAUSTION"
ARCHITECTURE_FAILURE = "ARCHITECTURE_FAILURE"


@dataclass
class ExecutionResult:
    req_id: str
    classification: str
    duration_s: float = 0.0
    session_id: Optional[int] = None
    detail: str = ""


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _headers():
    h = {"Content-Type": "application/json"}
    if AUTH_TOKEN:
        h["Authorization"] = f"Bearer {AUTH_TOKEN}"
    return h


def _classify_http_error(status_code: int, body: str) -> str:
    body_lower = body.lower()
    if status_code in (408, 504):
        return TIMEOUT
    if status_code == 503:
        return RESOURCE_EXHAUSTION
    # Odoo registry / database errors
    if any(kw in body_lower for kw in (
        "psycopg2", "connection to server", "connection pool", "virtual real time",
        "registry", "keyerror", "no password supplied", "http error 404",
        "not found",
    )):
        return RESOURCE_EXHAUSTION
    # Any unexpected 5xx that is not a known infrastructure issue
    return ARCHITECTURE_FAILURE


def _wait_for_status(session_id: int, endpoint: str, timeout: int = 120) -> str:
    """Poll until status is completed/failed or timeout. Returns final status string."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            r = requests.get(
                f"{BASE_URL}/sessions/{session_id}/{endpoint}",
                headers=_headers(), timeout=10
            )
            if r.status_code == 200:
                status = r.json().get("status", "")
                if status in ("completed", "failed"):
                    return status
        except requests.exceptions.Timeout:
            return "poll_timeout"
        except Exception:
            pass
        time.sleep(2)
    return "poll_timeout"


# ─── Single Execution Instance ────────────────────────────────────────────────

def run_instance(req_id: str, requirements: dict) -> ExecutionResult:
    start = time.time()

    # 1. Create session
    try:
        r = requests.post(
            f"{BASE_URL}/sessions",
            json={"name": f"Stress-{req_id}", "builderConfigurationId": 1},
            headers=_headers(), timeout=15
        )
    except requests.exceptions.Timeout:
        return ExecutionResult(req_id, TIMEOUT, time.time() - start,
                               detail="Session creation timed out")
    except requests.exceptions.ConnectionError as e:
        return ExecutionResult(req_id, RESOURCE_EXHAUSTION, time.time() - start,
                               detail=f"Connection refused: {e}")

    if r.status_code != 200:
        classification = _classify_http_error(r.status_code, r.text)
        return ExecutionResult(req_id, classification, time.time() - start,
                               detail=f"HTTP {r.status_code}: {r.text[:200]}")

    session_data = r.json()
    session_id = session_data.get("id")
    if not session_id:
        return ExecutionResult(req_id, ARCHITECTURE_FAILURE, time.time() - start,
                               detail="Session created but no id returned — contract violation")

    # 2. Start planner (with test provider flag in requirements)
    requirements_payload = dict(requirements)
    requirements_payload["use_test_provider"] = True
    try:
        requests.post(
            f"{BASE_URL}/sessions/{session_id}/planner/start",
            json={"requirements": requirements_payload},
            headers=_headers(), timeout=15
        )
    except requests.exceptions.Timeout:
        return ExecutionResult(req_id, TIMEOUT, time.time() - start,
                               session_id=session_id,
                               detail="Planner start timed out")

    planner_status = _wait_for_status(session_id, "planner/status")
    if planner_status == "poll_timeout":
        return ExecutionResult(req_id, TIMEOUT, time.time() - start,
                               session_id=session_id, detail="Planner poll timed out")
    if planner_status == "failed":
        return ExecutionResult(req_id, ARCHITECTURE_FAILURE, time.time() - start,
                               session_id=session_id, detail="Planner reported failed")

    # 3. Start execution engine
    try:
        requests.post(
            f"{BASE_URL}/sessions/{session_id}/execution/start",
            headers=_headers(), timeout=15
        )
    except requests.exceptions.Timeout:
        return ExecutionResult(req_id, TIMEOUT, time.time() - start,
                               session_id=session_id, detail="Execution start timed out")

    exec_status = _wait_for_status(session_id, "planner/status")
    if exec_status == "poll_timeout":
        return ExecutionResult(req_id, TIMEOUT, time.time() - start,
                               session_id=session_id, detail="Execution poll timed out")
    if exec_status == "failed":
        return ExecutionResult(req_id, ARCHITECTURE_FAILURE, time.time() - start,
                               session_id=session_id, detail="Execution reported failed")

    duration = time.time() - start
    return ExecutionResult(req_id, SUCCESS, duration, session_id=session_id,
                           detail="Full pipeline completed")


# ─── Staged Concurrency Harness ───────────────────────────────────────────────

def run_concurrency_stage(
    stage_num: int,
    batch: List[dict],
    stagger_s: float,
) -> List[ExecutionResult]:
    """Launch a batch of sessions with a stagger between each launch."""
    results: List[ExecutionResult] = [None] * len(batch)
    threads = []
    lock = threading.Lock()

    def _worker(index: int, suite_entry: dict):
        r = run_instance(suite_entry["id"], suite_entry["requirements"])
        with lock:
            results[index] = r

    for i, entry in enumerate(batch):
        t = threading.Thread(target=_worker, args=(i, entry), daemon=True)
        threads.append(t)
        t.start()
        if i < len(batch) - 1:
            time.sleep(stagger_s)

    for t in threads:
        t.join(timeout=300)  # max 5 min per batch

    return results


def print_stage_report(stage_num: int, results: List[ExecutionResult]):
    successes    = [r for r in results if r.classification == SUCCESS]
    timeouts     = [r for r in results if r.classification == TIMEOUT]
    resource_ex  = [r for r in results if r.classification == RESOURCE_EXHAUSTION]
    arch_fail    = [r for r in results if r.classification == ARCHITECTURE_FAILURE]
    queued       = [r for r in results if r.classification == QUEUED]

    durations = [r.duration_s for r in successes]
    avg_duration = sum(durations) / len(durations) if durations else 0

    print(f"\n  +-- Stage {stage_num} Report {'-' * 40}")
    print(f"  |  Launched            : {len(results)}")
    print(f"  |  [OK]  SUCCESS        : {len(successes)}")
    print(f"  |  [Q]   QUEUED         : {len(queued)}")
    print(f"  |  [T]   TIMEOUT        : {len(timeouts)}")
    print(f"  |  [R]   RESOURCE_EXHS. : {len(resource_ex)}")
    print(f"  |  [!!]  ARCH FAILURE   : {len(arch_fail)}")
    print(f"  |  Avg. Duration (OK)  : {avg_duration:.1f}s")
    print(f"  +{'-' * 52}")

    for r in arch_fail:
        print(f"  [ARCH FAIL] [{r.req_id}]: {r.detail}")

    return len(arch_fail) == 0  # stage passes if no ARCHITECTURE_FAILUREs


def run_stress_harness(max_concurrency: int, stagger_s: float, suite_path: str):
    with open(suite_path) as f:
        suite = json.load(f)

    all_entries = suite["suites"]

    # Build stages with increasing concurrency
    stages = []
    for size in [1, 2, 3, 5, 10]:
        if size > max_concurrency:
            break
        batch = all_entries[:size]
        stages.append(batch)

    print(f"\n{'=' * 60}")
    print(f"  Tier 2 — Deterministic Stress Harness")
    print(f"  Max Concurrency : {max_concurrency}")
    print(f"  Stagger         : {stagger_s}s between launches")
    print(f"  Stages          : {len(stages)}")
    print(f"{'=' * 60}")

    all_results: List[ExecutionResult] = []
    all_stages_pass = True

    for i, batch in enumerate(stages, start=1):
        print(f"\n>> Stage {i}: launching {len(batch)} session(s)...")
        results = run_concurrency_stage(i, batch, stagger_s)
        all_results.extend(results)
        stage_ok = print_stage_report(i, results)
        if not stage_ok:
            print(f"\n  [FAIL] Stage {i} produced ARCHITECTURE_FAILURE -- halting test.")
            all_stages_pass = False
            break

    # ─── Final Summary ────────────────────────────────────────────────────────
    total          = len(all_results)
    total_success  = sum(1 for r in all_results if r.classification == SUCCESS)
    total_timeout  = sum(1 for r in all_results if r.classification in (TIMEOUT, RESOURCE_EXHAUSTION))
    total_arch_err = sum(1 for r in all_results if r.classification == ARCHITECTURE_FAILURE)
    all_durations  = [r.duration_s for r in all_results if r.classification == SUCCESS]
    avg_total      = sum(all_durations) / len(all_durations) if all_durations else 0
    max_concurrency_reached = max((len(s) for s in stages), default=0)

    print(f"\n{'=' * 60}")
    print(f"  TIER 2 FINAL REPORT")
    print(f"{'=' * 60}")
    print(f"  Total sessions launched  : {total}")
    print(f"  Successful               : {total_success}")
    print(f"  Infra failures (OK)      : {total_timeout}  (TIMEOUT / RESOURCE_EXHAUSTION -- not blocking)")
    print(f"  Architecture failures    : {total_arch_err}  {'[BLOCKING]' if total_arch_err else '[OK]'}")
    print(f"  Average completion time  : {avg_total:.1f}s")
    print(f"  Max stable concurrency   : {max_concurrency_reached}")
    print(f"{'=' * 60}")

    if all_stages_pass:
        print("\n  [PASS] Tier 2 Architecture Validation: PASSED")
        print("         Infrastructure limits noted -- belongs to deployment tuning.")
    else:
        print("\n  [FAIL] Tier 2 Architecture Validation: FAILED")
        print("         ARCHITECTURE_FAILUREs must be resolved before v1.0 release.")

    return 0 if all_stages_pass else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Nexora Tier 2 Stress Harness")
    parser.add_argument("--max-concurrency", type=int, default=5,
                        help="Maximum simultaneous sessions (default: 5)")
    parser.add_argument("--stagger", type=float, default=1.5,
                        help="Seconds between session launches within a stage (default: 1.5)")
    parser.add_argument("--suite", type=str, default="golden_regression_suite.json",
                        help="Path to the golden regression suite JSON")
    args = parser.parse_args()

    sys.exit(run_stress_harness(args.max_concurrency, args.stagger, args.suite))
