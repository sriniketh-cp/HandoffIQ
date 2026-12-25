from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json

base=Path('dist')
def read(name):
    return (base/name).read_text(encoding='utf8')
page=read('audit.html').replace('<link rel="stylesheet" href="replay.css">','<style>'+read('replay.css')+'</style>')
page=page.replace('href="./','href="https://sriniketh-cp.github.io/HandoffIQ/dist/').replace('href="sample.csv" download','id="sample" download="sample.csv"')
script='const rawCSV='+json.dumps(read('sample.csv'))+';\ndocument.getElementById("sample").href=URL.createObjectURL(new Blob([rawCSV]));\n'
script+=read('engine.mjs').replace('export ','')+'\n'
script+=read('workbench.mjs').split('\n',1)[1].replace("await (await fetch('./sample.csv')).text()", "rawCSV")
standalone=Path('HandoffIQ-Studio-4.1.html')
standalone.write_text(page.replace('<script type=module src="workbench.mjs"></script>','<script type=module>'+script+'</script>'),encoding='utf8')
with ZipFile('HandoffIQ-Studio-4.1.zip','w',ZIP_DEFLATED) as z:
 for f in sorted([standalone,*base.glob('*'),*Path('.github/workflows').glob('*.yml'),*map(Path,['package.py','README.md','LICENSE','engine.test.mjs','test.cjs','research-test.cjs'])]):
  if f.is_file() and f.suffix!='.zip' and not f.name.startswith('.'):z.write(f)
