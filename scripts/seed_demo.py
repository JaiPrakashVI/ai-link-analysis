"""
Export or verify Citeline's read-only demo workspace payload ("Northwind Notes (Sample Data)").
Zero live API keys or network calls required.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.launch.service import LaunchService


def main() -> None:
    parser = argparse.ArgumentParser(description="Inspect or export Citeline Sample Data fixture.")
    parser.add_argument("--out", type=str, default="", help="Optional JSON output file path.")
    args = parser.parse_args()

    payload = LaunchService().get_demo_workspace()
    text = json.dumps(payload, indent=2)
    if args.out:
        Path(args.out).write_text(text + "\n", encoding="utf-8")
        print(f"Wrote sample workspace fixture to {args.out}")
    else:
        print(text)


if __name__ == "__main__":
    main()
