"""Run with the ERP-Standard repository root as the first argument."""
from pathlib import Path
from collections import Counter
import re,sys,json
out=[]
skip=set("tenant_id company_id branch_id id state version created_at created_by updated_at updated_by".split())
for path in sorted(Path(sys.argv[1]).glob("*/*.md")):
    t=path.read_text()
    h=re.search(r"^# (M\d+\.\d+) · (.*)",t,re.M)
    if not h:continue
    forms=[]
    for name,body in re.findall(r"^### `(\w+)`(.*?)(?=^##|\Z)",t,re.M|re.S):
        fields=[]
        for k,kind,p,label in re.findall(r"^\| `(\w+)` \| (\S+) \| (Required|Optional) \| (.*?) \|",body,re.M):
            if k in skip:continue
            ref=re.search(r"FK → [\[`](\w+)",label)
            if re.search(r"password|credential_hash|secret|access_token|private_key",k):continue
            fields.append([k,kind,int(p=="Required"),ref[1] if ref else ""])
        unique=re.search(r"Unique `\((.*?)\)",body)
        keys=[x for x in unique[1].split(", ") if x not in skip] if unique else []
        forms.append(dict(name=name,keys=keys,fields=fields))
    out.append(dict(id=h[1],domain=path.parent.name,title=h[2],rule=re.search(r"\*\*Business rule\*\* — (.*)",t)[1],
        steps=re.findall(r"^\d+\. (.*)",t,re.M),forms=forms))
out.sort(key=lambda r:r["id"])
assert len(out)==256 and sum(len(x["forms"]) for x in out)==550
Path(__file__).with_name("catalogue.json").write_text("[\n"+",\n".join(json.dumps(r,ensure_ascii=False,separators=(",",":")) for r in out)+"\n]\n")
