"""Compatibility CLI for the no-install preview (Node is only needed at build time)."""
from pathlib import Path
import subprocess
import sys

module = Path(__file__).with_name("document.mjs").resolve().as_uri()
with open(sys.argv[1], "wb") as out:
    subprocess.run(
        ["node", "--input-type=module", "-e",
         "const {previewDocument} = await import(process.argv[1]); process.stdout.write(previewDocument());",
         module], stdout=out, check=True,
    )
