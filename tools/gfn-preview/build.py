"""Build a self-contained browser preview; end users do not need Python."""
from pathlib import Path
import base64, json, sys
here=Path(__file__).resolve().parent
root=here.parent.parent
labels=json.loads((root/'weapon-catalog.json').read_text())['labels']
catalog={id:{'label':label,'src':'data:image/svg+xml;base64,'+base64.b64encode((root/'src/weapon-icons'/f'{id}.svg').read_bytes()).decode('ascii')} for id,label in labels.items()}
out=Path(sys.argv[1])
out.write_text((here/'template.html').read_text().replace('__CATALOG__',json.dumps(catalog).replace('<','\\u003c')).replace('__CORE__',(here/'core.mjs').read_text().replace('export function','function')),encoding='utf8')
