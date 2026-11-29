#!/usr/bin/env python3
"""Validate the deployed site's local navigation and asset graph."""
from pathlib import Path
from collections import Counter
import csv
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote, parse_qs
import json,re,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
ORIGIN='anisrojbi.fr'
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__(convert_charrefs=True);self.ids=[];self.refs=[];self.h1=0;self.lang=None;self.issues=[];self.forms=0;self.labels=set();self.form_fields={};self.has_form_status=False
  self.in_footer=False;self.in_statement_link=False;self.footer_statement_labels=[]
  self.descriptions=[];self.canonicals=[];self.alternates={};self.footer_badges=[];self.footer_links=[];self.footer_text=[]
  self.feed(text)
  if self.forms:
   required={'name','email','subject','message'}
   missing=sorted(required-set(self.form_fields))
   if missing:self.issues.append('Missing required contact fields: '+', '.join(missing))
   for name in sorted(required & set(self.form_fields)):
    field=self.form_fields[name]
    if not field.get('required'):self.issues.append('Contact field not required: '+name)
    if not field.get('id') or field.get('id') not in self.labels:self.issues.append('Contact field without explicit label: '+name)
   if '_gotcha' not in self.form_fields:self.issues.append('Missing contact honeypot')
   if not self.has_form_status:self.issues.append('Missing accessible form status')
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='meta' and a.get('name')=='description':self.descriptions.append(a.get('content','').strip())
  if tag=='footer':self.in_footer=True
  if self.in_footer and tag=='a' and Path(urlsplit(a.get('href','')).path).name in {'accessibilite.html','accessibility.html'}:
   self.in_statement_link=True
   self.footer_statement_labels.append('')
  if tag=='link' and a.get('rel')=='canonical':self.canonicals.append(a.get('href'))
  if tag=='link' and a.get('rel')=='alternate' and a.get('hreflang'):
   self.alternates.setdefault(a['hreflang'],[]).append(a.get('href'))
  if self.in_footer and tag=='a':
   self.footer_links.append(a.get('href',''))
   if 'html-check' in a.get('class','').split():self.footer_badges.append(a.get('href',''))
  if tag=='html': self.lang=a.get('lang')
  if tag=='h1': self.h1+=1
  if 'id' in a:self.ids.append(a['id'])
  if tag=='img' and 'alt' not in a:self.issues.append('Missing image alternative')
  if tag=='form':
   self.forms+=1
   action=a.get('action','');method=a.get('method','').lower();u=urlsplit(action)
   if not (u.scheme=='https' and u.netloc=='formspree.io' and u.path.startswith('/f/')):self.issues.append('Form without approved HTTPS Formspree endpoint')
   if method!='post':self.issues.append('Contact form must use POST')
  if tag=='label' and a.get('for'):self.labels.add(a['for'])
  if tag in {'input','textarea','select'} and a.get('name'):
   self.form_fields[a['name']]={'id':a.get('id'),'required':'required' in a,'value':a.get('value'),'tag':tag}
  if 'data-form-status' in a and a.get('role')=='status' and a.get('aria-live') in {'polite','assertive'}:self.has_form_status=True
  for key in ['href','src','action']:
   if a.get(key):self.refs.append(a[key])
  if a.get('srcset'):
   self.refs.extend(x.strip().split()[0] for x in a['srcset'].split(','))
 def handle_data(self,data):
  if self.in_footer:self.footer_text.append(data)
  if self.in_statement_link:self.footer_statement_labels[-1]+=data
 def handle_endtag(self,tag):
  if tag=='a':self.in_statement_link=False
  if tag=='footer':self.in_footer=False

def audit_totals(pages):
    with (ROOT / 'audit/rgaa-2026-11/grille.csv').open(encoding='utf-8-sig', newline='') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        criteria = reader.fieldnames[2:]
    if len(set(criteria)) != 106:
        raise ValueError('Expected the 106 RGAA 4.1.2 criteria in the published matrix')
    if len(rows) != len(pages) or {row['Page'] for row in rows} != pages:
        raise ValueError('The published audit matrix must cover every HTML page exactly once')
    totals = Counter()
    for criterion in criteria:
        values = {row[criterion] for row in rows}
        if not values <= {'C', 'NC', 'NA', 'NT'}:
            raise ValueError(f'Unknown result for criterion {criterion}: {values}')
        # One failed page prevents a pass. An unfinished check cannot establish a pass.
        result = next(code for code in ('NC', 'NT', 'C', 'NA') if code in values)
        totals[result] += 1
    return totals

files=sorted(p for p in ROOT.rglob('*.html') if not any(x in {'node_modules','test-output','.git'} for x in p.parts));parsed={p:Page(p.read_text()) for p in files};issues=[];checks=0
# The November matrix describes the 29 pages assessed at that date.
# New pages still receive all live checks below.
pages_since_audit = {'mentions-legales.html', 'en/legal-notice.html', 'merci.html', 'en/thank-you.html', 'en/404.html', 'entreprises.html', 'en/industry-partners.html'}
current_pages = {p.relative_to(ROOT).as_posix() for p in files}
if not pages_since_audit <= current_pages:
    raise ValueError('Missing a page added after the November audit')
totals = audit_totals(current_pages - pages_since_audit)
met = totals['C']
applicable = met + totals['NC'] + totals['NT']
percentage = f'{100 * met / applicable:.1f}'
fr_percent = percentage.replace('.', ',') + ' %'
en_percent = percentage + '%'
footer_labels = {
    'fr': 'Accessibilité · ' + fr_percent + (' (bilan provisoire)' if totals['NT'] else ''),
    'en': 'Accessibility · ' + en_percent + (' (interim result)' if totals['NT'] else '')
}
statements = {
    'accessibilite.html': f'{met} critères validés sur {applicable} applicables ({fr_percent})',
    'en/accessibility.html': f'{met} of {applicable} applicable criteria met ({en_percent})'
}
for name, result in statements.items():
    if f'<strong id="audit-result">{result}</strong>' not in (ROOT / name).read_text():
        issues.append([name, 'The published result must agree with the audit matrix'])
for p,page in parsed.items():
 rel=str(p.relative_to(ROOT));text=p.read_text()
 public_path=rel.removesuffix('index.html') if p.name=='index.html' else rel
 url='https://'+ORIGIN+'/'+public_path
 if page.canonicals!=[url]:issues.append([rel,'Expected a single self-referencing canonical URL'])
 if (set(page.alternates)!={'fr','en','x-default'} or any(len(v)!=1 for v in page.alternates.values())
     or page.alternates.get(page.lang)!=[url] or page.alternates.get('x-default')!=page.alternates.get('en')):
  issues.append([rel,'Incorrect language alternates or English default'])
 else:
  for lang in ('fr','en'):
   alt=urlsplit(page.alternates[lang][0])
   target=ROOT/alt.path.lstrip('/')
   if target.is_dir():target=target/'index.html'
   peer=parsed.get(target)
   if alt.scheme!='https' or alt.netloc!=ORIGIN or not peer or peer.lang!=lang or peer.alternates!=page.alternates:
    issues.append([rel,'Non-reciprocal alternate: '+lang])
 badge=urlsplit(page.footer_badges[0]) if len(page.footer_badges)==1 else urlsplit('')
 if badge.scheme!='https' or badge.netloc!='validator.w3.org' or badge.path!='/nu/' or parse_qs(badge.query)!={'doc':[url]}:
  issues.append([rel,'Footer Nu badge must validate this page'])
 en=page.lang=='en'
 legal='legal-notice.html' if en else 'mentions-legales.html'
 if sum(Path(urlsplit(link).path).name==legal for link in page.footer_links)!=1:
  issues.append([rel,'Missing or duplicated legal notice link'])
 home=parsed[ROOT / ('en/index.html' if en else 'index.html')]
 prefix='Updated ' if en else 'Mise à jour en '
 date=next((item for item in home.footer_text if item.startswith(prefix)),None)
 if date is None or date not in page.footer_text:
  issues.append([rel,'Footer update date differs from the home page'])
 if page.forms:
  next_url='https://'+ORIGIN+('/en/thank-you.html' if en else '/merci.html')
  if page.form_fields.get('_next',{}).get('value')!=next_url or page.form_fields.get('subject',{}).get('tag')!='select':
   issues.append([rel,'Incorrect confirmation target or subject selector'])
 for issue in page.issues:issues.append([rel,issue])
 expected_footer=footer_labels.get(page.lang)
 if not expected_footer or [' '.join(label.split()) for label in page.footer_statement_labels]!=[expected_footer]:
  issues.append([rel,'Footer link does not match the published audit result in this language'])
 if not page.lang:issues.append([rel,'Missing language'])
 if page.h1!=1:issues.append([rel,'Expected one h1'])
 if len(set(page.ids))!=len(page.ids):issues.append([rel,'Duplicate IDs'])
 if '.example' in text or 'data-netlify' in text:issues.append([rel,'Stale deployment configuration'])
 if not re.search(r'<title>[^<]+</title>',text):issues.append([rel,'Missing title'])
 addresses=re.findall(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}',text)
 if any(address not in {'nom@example.org','name@example.org'} for address in addresses):
  issues.append([rel,'Public receiving email in HTML'])
 for ref in page.refs:
  u=urlsplit(ref)
  if u.scheme and u.scheme not in ('http','https'):continue
  if u.netloc and u.netloc!=ORIGIN:continue
  path=unquote(u.path)
  target=(ROOT/path.lstrip('/') if path.startswith('/') or u.netloc else p.parent/path).resolve() if path else p
  if target.is_dir():target=target/'index.html'
  checks+=1
  if not target.is_file():issues.append([rel,'Missing resource: '+ref]);continue
  if u.fragment and target.suffix=='.html' and unquote(u.fragment) not in parsed[target].ids:issues.append([rel,'Missing anchor: '+ref])
for p in (ROOT/'assets/css').glob('*.css'):
 for ref in re.findall(r'url\([\'\"]?([^\)\'\"]+)',p.read_text()):
  if ref.startswith(('data:','http','#')):continue
  if not (p.parent/ref).is_file():issues.append([str(p.relative_to(ROOT)),'Missing CSS asset: '+ref])
for teaching, employers in [('enseignement.html', 'entreprises.html'), ('en/teaching.html', 'en/industry-partners.html')]:
 def calendar(filename):
  return re.findall(r'<table\b[^>]*class="[^"]*\bplacement-table\b[^"]*"[^>]*>.*?</table>', (ROOT/filename).read_text(), re.S)
 master_calendar = calendar(teaching)
 if len(master_calendar) != 1 or master_calendar != calendar(employers):
  issues.append([employers, 'Employer and teaching calendars must agree'])
sitemap_urls = {node.text for node in ET.parse(ROOT/'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
for file, page in parsed.items():
 text = file.read_text()
 path = file.relative_to(ROOT).as_posix()
 if len(page.descriptions)!=1 or not page.descriptions[0]:
  issues.append([path, 'Missing search description'])
 if 'noindex' not in text and page.canonicals and page.canonicals[0] not in sitemap_urls:
  issues.append([path, 'Indexable page absent from sitemap'])
for loc in ET.parse(ROOT/'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc'):
 u=urlsplit(loc.text);p=ROOT/u.path.lstrip('/')
 if p.is_dir():p=p/'index.html'
 if u.netloc!=ORIGIN or not p.is_file():issues.append(['sitemap.xml','Invalid URL: '+loc.text])
json.loads((ROOT/'site.webmanifest').read_text())
result={'pages':len(files),'local_references_checked':checks,'images':len(list((ROOT/'assets/img').glob('*'))),'pdf_documents':len(list((ROOT/'assets/docs').glob('*.pdf'))),'issues':issues,'passed':not issues}
(ROOT/'VALIDATION-REPORT.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False,indent=2))
raise SystemExit(bool(issues))
