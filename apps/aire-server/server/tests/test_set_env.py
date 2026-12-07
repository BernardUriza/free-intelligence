"""`scripts/set_env.sh` rotates one failover credential on the box. It must touch
that one line, keep every other, leave the previous file behind, and refuse any
name outside its short list: the engine's own door token is not rotatable here."""

import os
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parent.parent / "scripts" / "set_env.sh"
BEFORE = "AIRE_AUTH_TOKEN=owner\nCLAUDE_CODE_OAUTH_TOKEN_BACKUP=old\nAIRE_MAX_BUDGET_USD=1.0\n"


def _run(env_file, name, value):
    return subprocess.run(["bash", str(SCRIPT), name], input=value, text=True, capture_output=True,
                          env={**os.environ, "AIRE_ENV_FILE": str(env_file)})


@pytest.fixture
def env_file(tmp_path):
    path = tmp_path / "env"
    path.write_text(BEFORE)
    return path


def test_it_replaces_the_one_line_and_keeps_the_rest(env_file):
    done = _run(env_file, "CLAUDE_CODE_OAUTH_TOKEN_BACKUP", "new-token\n")
    assert done.returncode == 0
    assert sorted(env_file.read_text().splitlines()) == sorted(
        ["AIRE_AUTH_TOKEN=owner", "CLAUDE_CODE_OAUTH_TOKEN_BACKUP=new-token", "AIRE_MAX_BUDGET_USD=1.0"])
    assert "new-token" not in done.stdout + done.stderr


def test_the_previous_file_survives_with_owner_only_permissions(env_file):
    _run(env_file, "CLAUDE_CODE_OAUTH_TOKEN_BACKUP", "new-token")
    assert Path(f"{env_file}.prev").read_text() == BEFORE
    assert env_file.stat().st_mode & 0o077 == 0


def test_a_slot_that_was_absent_is_added(env_file):
    assert _run(env_file, "ANTHROPIC_API_KEY_FALLBACK", "sk-x").returncode == 0
    assert "ANTHROPIC_API_KEY_FALLBACK=sk-x" in env_file.read_text().splitlines()


@pytest.mark.parametrize("name", ["AIRE_AUTH_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN", "PATH"])
def test_a_name_outside_the_list_is_refused_and_nothing_moves(env_file, name):
    assert _run(env_file, name, "x").returncode == 2
    assert env_file.read_text() == BEFORE


@pytest.mark.parametrize("value", ["", "two words", "a\nINJECTED=1"])
def test_an_empty_or_spaced_value_is_refused(env_file, value):
    assert _run(env_file, "CLAUDE_CODE_OAUTH_TOKEN_BACKUP", value).returncode == 2
    assert env_file.read_text() == BEFORE
