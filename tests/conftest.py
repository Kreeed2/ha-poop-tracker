"""Test configuration allowing standalone unit tests without full HA runtime."""

from __future__ import annotations

import importlib.util
from pathlib import Path
import sys
import types

COMPONENT_DIR = Path(__file__).resolve().parent.parent / "custom_components" / "poop_tracker"


def _register_standalone_package() -> None:
    """Register lightweight package shim so submodules can be imported directly."""
    pkg_name = "poop_tracker_pkg"
    if pkg_name in sys.modules:
        return

    pkg = types.ModuleType(pkg_name)
    pkg.__path__ = [str(COMPONENT_DIR)]  # type: ignore[attr-defined]
    sys.modules[pkg_name] = pkg

    for module_name in ("const", "storage", "location"):
        full_name = f"{pkg_name}.{module_name}"
        spec = importlib.util.spec_from_file_location(
            full_name, COMPONENT_DIR / f"{module_name}.py"
        )
        assert spec is not None and spec.loader is not None
        mod = importlib.util.module_from_spec(spec)
        sys.modules[full_name] = mod
        spec.loader.exec_module(mod)


_register_standalone_package()
