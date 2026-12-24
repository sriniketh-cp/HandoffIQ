from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
out=Path('dist/HandoffIQ-V3.zip')
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for f in sorted([*Path('dist').glob('*'),*Path('.github/workflows').glob('*.yml'),*map(Path,['package.py','README.md','LICENSE','engine.test.mjs','test.cjs','research-test.cjs'])]):
  if f.is_file() and f!=out and not f.name.startswith('.'):z.write(f)
