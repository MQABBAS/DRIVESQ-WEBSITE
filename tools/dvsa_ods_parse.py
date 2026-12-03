import zipfile, sys, json
import xml.etree.ElementTree as ET
NS={'t':'urn:oasis:names:tc:opendocument:xmlns:table:1.0','x':'urn:oasis:names:tc:opendocument:xmlns:text:1.0','o':'urn:oasis:names:tc:opendocument:xmlns:office:1.0'}
T='{%s}'%NS['t']; X='{%s}'%NS['x']; O='{%s}'%NS['o']
want=set(sys.argv[2].split(','))
out={}
z=zipfile.ZipFile(sys.argv[1]); f=z.open('content.xml')
cur=None
for ev,el in ET.iterparse(f,events=('start','end')):
    if el.tag==T+'table':
        if ev=='start':
            cur=el.get(T+'name'); 
        else:
            cur=None; el.clear()
    elif el.tag==T+'table-row' and ev=='end':
        if cur in want:
            row=[]
            for c in el.findall(T+'table-cell'):
                rep=int(c.get(T+'number-columns-repeated','1'))
                vt=c.get(O+'value-type')
                if vt in ('float','percentage'): v=float(c.get(O+'value'))
                else: v=''.join(''.join(p.itertext()) for p in c.findall(X+'p'))
                row.extend([v]*min(rep,3))
            while row and row[-1]=='': row.pop()
            out.setdefault(cur,[]).append(row)
        el.clear()
json.dump(out,open(sys.argv[3],'w'))
print({k:len(v) for k,v in out.items()})
