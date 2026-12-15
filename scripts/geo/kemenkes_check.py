"""Parser & pemeriksa tabel lampiran Profil Kesehatan Indonesia (hasil ekstraksi)."""
import sys, re
def num(s):
    s=s.strip()
    if s in ('','-','–','—','NA','na'): return None
    s=s.replace('.','').replace(',','.')
    try: return float(s)
    except: return 'ERR:'+s
def load(path, dec=';4'):
    rows=[l.rstrip('\n').split('|') for l in open(path) if l.strip()]
    head=rows[0]; body=[r for r in rows[1:] if r[0].strip().isdigit()]; tot=[r for r in rows[1:] if not r[0].strip().isdigit()]
    return head, body, tot
def dec_total(s, m=';4'):
    for a,b in zip(m[0::2], m[1::2]): s=s.replace(a,b)
    return s
if __name__=='__main__':
    path=sys.argv[1]; head,body,tot=load(path)
    print(len(body),'rows; head:',head)
    bad=[(r[0],r[1],c,v) for r in body for c,v in zip(head[2:],r[2:]) if isinstance(num(v),str)]
    if bad: print('BAD', bad[:10])
    if len(body)!=38: print('!! expected 38 rows, got',len(body), [r[1] for r in body])
    t=tot[0] if tot else None
    for i,c in enumerate(head[2:],start=2):
        vals=[num(r[i]) if i<len(r) else None for r in body]
        s=sum(v for v in vals if isinstance(v,float))
        tv=num(dec_total(t[i-1])) if t and i-1<len(t) else None
        flag='' if tv is None or isinstance(tv,str) else ('OK' if abs(s-tv)<0.5 else f'diff {s-tv:+.1f}')
        print(f'{c:28s} sum={s:14,.1f} total={tv} {flag}')
