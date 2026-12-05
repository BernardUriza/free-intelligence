"""The daemon's dependencies name one version each.

Unpinned, CI installed whatever was newest while the droplet kept what it had
on provisioning day: on 2026-12-05 the suite ran on claude-agent-sdk 0.2.190
and the box served 0.2.123. A green suite said nothing about production.
"""

from pathlib import Path

REQUIREMENTS = Path(__file__).resolve().parent.parent / "requirements.txt"


def _lines() -> list[str]:
    raw = REQUIREMENTS.read_text(encoding="utf-8").splitlines()
    return [line.strip() for line in raw if line.strip() and not line.startswith("#")]


def test_every_dependency_is_pinned_to_one_version():
    loose = [line for line in _lines() if "==" not in line]
    assert not loose, f"unpinned: {loose}. CI and the droplet would drift apart again"


def test_the_process_runs_the_versions_the_file_names():
    """What `/health` reports must be what the file asked for, or the pin is decoration."""
    from aire.arming import versions

    running = versions()
    asked = {line.split("==")[0].split("[")[0]: line.split("==")[1] for line in _lines()}
    assert {name: running[name] for name in asked} == asked
