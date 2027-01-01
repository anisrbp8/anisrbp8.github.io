#!/usr/bin/env python3
"""Validate the deployed site's local navigation and asset graph."""
from pathlib import Path
from collections import Counter
from datetime import datetime
import csv
from asset_versions import versions, versioned
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote, parse_qs
import json,re,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
ORIGIN='anisrojbi.fr'
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__(convert_charrefs=True);self.ids=[];self.refs=[];self.h1=0;self.lang=None;self.issues=[];self.forms=0;self.labels=set();self.form_fields={};self.has_form_status=False
  self.in_footer=False;self.in_statement_link=False;self.footer_statement_labels=[]
  self.canonicals=[];self.alternates={};self.footer_badges=[];self.footer_links=[];self.footer_text=[]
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
pages_since_audit = {'mentions-legales.html', 'en/legal-notice.html', 'merci.html', 'en/thank-you.html', 'en/404.html'}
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
    'fr': 'Accessibilité · bilan du 23 novembre 2026',
    'en': 'Accessibility · 23 November 2026 assessment'
}
statements = {
    'accessibilite.html': f'{met} critères validés sur {applicable} applicables ({fr_percent})',
    'en/accessibility.html': f'{met} of {applicable} applicable criteria met ({en_percent})'
}
for name, result in statements.items():
    if f'<strong id="audit-result">{result}</strong>' not in (ROOT / name).read_text():
        issues.append([name, 'The published result must agree with the audit matrix'])
asset_hashes = versions()
for p,page in parsed.items():
 rel=str(p.relative_to(ROOT));text=p.read_text()
 if versioned(text, asset_hashes) != text:
  issues.append([rel,'Stale CSS/JS version. Run python3 scripts/asset_versions.py'])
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
 # Each translation reports its own update month. Check dated pages against
 # their structured metadata and the sitemap instead of the homepage.
 prefix='Updated ' if en else 'Mise à jour en '
 dates=[item for item in page.footer_text if item.startswith(prefix)]
 if len(dates)!=1:
  issues.append([rel,'Expected one footer update date'])
 if page.forms:
  if page.form_fields.get('_language',{}).get('value')!=page.lang:
   issues.append([rel,'Contact language does not match the page'])
  next_url='https://'+ORIGIN+('/en/thank-you.html' if en else '/merci.html')
  if page.form_fields.get('_next',{}).get('value')!=next_url or page.form_fields.get('subject',{}).get('tag')!='select':
   issues.append([rel,'Incorrect confirmation target or subject selector'])
 for issue in page.issues:issues.append([rel,issue])
 expected_footer=footer_labels.get(page.lang)
 if not expected_footer or [' '.join(label.split()) for label in page.footer_statement_labels]!=[expected_footer]:
  issues.append([rel,'Footer link must identify the dated assessment in this language'])
 if not page.lang:issues.append([rel,'Missing language'])
 if page.h1!=1:issues.append([rel,'Expected one h1'])
 if len(set(page.ids))!=len(page.ids):issues.append([rel,'Duplicate IDs'])
 if '.example' in text or 'data-netlify' in text:issues.append([rel,'Stale deployment configuration'])
 if not re.search(r'<title>[^<]+</title>',text):issues.append([rel,'Missing title'])
 if re.search(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}',text):issues.append([rel,'Public receiving email in HTML'])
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
# SEO: guard the complete bilingual index, visible title and machine-readable identity.
class SeoPage(HTMLParser):
 def __init__(self,source):
  super().__init__(convert_charrefs=True)
  self.title=[];self.meta={};self.graphs=[];self.in_title=False;self.in_json=False;self.in_head=False
  self.feed(source)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='head':self.in_head=True
  if tag=='title' and self.in_head:self.in_title=True
  if tag=='meta' and self.in_head and (key:=a.get('name') or a.get('property')):
   self.meta.setdefault(key,[]).append(a.get('content',''))
  if tag=='script' and a.get('type')=='application/ld+json':
   self.in_json=True;self.graphs.append('')
 def handle_endtag(self,tag):
  if tag=='head':self.in_head=False
  if tag=='title':self.in_title=False
  if tag=='script':self.in_json=False
 def handle_data(self,data):
  if self.in_title:self.title.append(data)
  if self.in_json:self.graphs[-1]+=data

def seo_issue(name,message):
 issues.append([name,message])

sitemap_entries=ET.parse(ROOT/'sitemap.xml').findall('{http://www.sitemaps.org/schemas/sitemap/0.9}url')
sitemap={}
for entry in sitemap_entries:
 loc=entry.findtext('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')
 modified=entry.findtext('{http://www.sitemaps.org/schemas/sitemap/0.9}lastmod')
 if loc in sitemap:seo_issue('sitemap.xml','Duplicate URL: '+str(loc))
 sitemap[loc]=modified
 if not loc or urlsplit(loc).scheme!='https' or urlsplit(loc).netloc!=ORIGIN:
  seo_issue('sitemap.xml','Invalid canonical URL: '+str(loc))
robots=(ROOT/'robots.txt').read_text().splitlines()
if 'Sitemap: https://'+ORIGIN+'/sitemap.xml' not in robots:
 seo_issue('robots.txt','Missing canonical sitemap declaration')
indexable=set();titles={};descriptions={};identity=None;publications={}
person_id='https://'+ORIGIN+'/#anis-rojbi'
for p,page in parsed.items():
 rel=p.relative_to(ROOT).as_posix()
 seo=SeoPage(p.read_text());title=''.join(seo.title).strip()
 robots=seo.meta.get('robots',[])
 url=page.canonicals[0] if len(page.canonicals)==1 else ''
 if len(robots)!=1:
  seo_issue(rel,'Expected one explicit robots directive')
 if any('noindex' in re.split(r'[,\s]+',value.lower()) for value in robots):
  if url in sitemap:seo_issue(rel,'Noindex page included in sitemap')
  continue
 indexable.add(url)
 if not title or title in titles:seo_issue(rel,'Missing or duplicate indexable title')
 titles[title]=rel
 descs=seo.meta.get('description',[])
 if len(descs)!=1 or not descs[0].strip():
  seo_issue(rel,'Expected one nonempty page description');continue
 desc=descs[0]
 if desc in descriptions:seo_issue(rel,'Duplicate indexable description')
 descriptions[desc]=rel
 for field,value in [('og:title',title),('og:description',desc),('og:url',url)]:
  if seo.meta.get(field)!=[value]:seo_issue(rel,'Inconsistent '+field)
 if len(seo.graphs)!=1:
  seo_issue(rel,'Expected one JSON-LD graph');continue
 try:
  graph=json.loads(seo.graphs[0])['@graph']
  person=next(node for node in graph if node.get('@type')=='Person')
  website=next(node for node in graph if node.get('@type')=='WebSite')
  web=next(node for node in graph if node.get('url')==url and node.get('@id')==url+'#webpage')
  if any(web.get(key)!=value for key,value in [('name',title),('description',desc),('inLanguage',page.lang)]):
   seo_issue(rel,'JSON-LD page metadata differs from HTML')
  if str(web.get('dateModified',''))[:10]!=sitemap.get(url):
   seo_issue(rel,'Sitemap lastmod differs from JSON-LD dateModified')
  if web.get('@type')=='ProfilePage':
   modified=str(web.get('dateModified',''))
   try:
    instant=datetime.fromisoformat(modified.replace('Z','+00:00'))
    if 'T' not in modified or instant.utcoffset() is None:
     raise ValueError
   except ValueError:
    seo_issue(rel,'ProfilePage dateModified must include a time and UTC offset')
  months=('January February March April May June July August September October November December' if page.lang=='en' else 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre').split()
  year,month,_=sitemap[url].split('-')
  update=('Updated ' if page.lang=='en' else 'Mise à jour en ')+months[int(month)-1]+' '+year
  if update not in page.footer_text:
   seo_issue(rel,'Footer month differs from this page’s last modification date')
  if person.get('@id')!=person_id or website.get('publisher',{}).get('@id')!=person_id:
   seo_issue(rel,'Inconsistent Person identity')
  if web.get('@type')=='ProfilePage' and web.get('mainEntity',{}).get('@id')!=person_id:
   seo_issue(rel,'Profile page does not identify the person')
  if person.get('givenName')!='Anis' or person.get('familyName')!='Rojbi' or not {'Rojbi Anis','A. Rojbi'}.issubset(person.get('alternateName',[])):
   seo_issue(rel,'Check the researcher name, family name and published name variants')
  if rel in {'recherche.html','en/research.html'}:
   sections=web.get('hasPart',[])
   expected={url+'#'+anchor for anchor in page.ids if re.fullmatch(r'(?:axe|area)-[0-9]+',anchor)}
   if not expected or {section.get('url') for section in sections}!=expected or len(sections)!=len(expected):
    seo_issue(rel,'Research topics must point to the matching sections of this page')
  affiliations=person.get('affiliation',[])
  if not affiliations or person.get('worksFor',{}).get('@id')!=affiliations[0].get('@id') or not all(a.get('@id') and a.get('url') for a in affiliations):
   seo_issue(rel,'Inconsistent organization identity')
  signature=(person.get('name'),tuple(sorted(person.get('alternateName',[]))),tuple(sorted(person.get('sameAs',[]))),tuple((a['@id'],a['url']) for a in affiliations))
  if identity is None:identity=signature
  elif signature!=identity:seo_issue(rel,'Person aliases, profiles or affiliations differ between pages')
  if web.get('@type')=='CollectionPage':
   items=web['mainEntity']['itemListElement']
   publications[page.lang]=[(i['item']['@id'],i['item']['name'],i['item']['author']) for i in items]
 except (KeyError,TypeError,ValueError,StopIteration,IndexError) as exc:
  seo_issue(rel,'Invalid JSON-LD: '+str(exc))
if indexable!=set(sitemap):
 seo_issue('sitemap.xml','Indexable URL set differs from sitemap: '+str(sorted(indexable ^ set(sitemap))))
if publications.get('fr')!=publications.get('en'):
 seo_issue('publications.html','French and English bibliographies differ in work identity, title or authors')
json.loads((ROOT/'site.webmanifest').read_text())
result={'pages':len(files),'local_references_checked':checks,'images':len(list((ROOT/'assets/img').glob('*'))),'pdf_documents':len(list((ROOT/'assets/docs').glob('*.pdf'))),'indexable_pages':len(indexable),'issues':issues,'passed':not issues}
(ROOT/'VALIDATION-REPORT.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False,indent=2))
raise SystemExit(bool(issues))
