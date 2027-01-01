// Functional visitor journeys and progressive enhancement, on a local or public site.
const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const base=process.env.BASE_URL||'http://127.0.0.1:8890';
const server=process.env.BASE_URL?null:spawn('python3',['-m','http.server','8890','--bind','127.0.0.1','--directory',root],{stdio:'ignore'});
const checks=[];let browser,runError=null;
async function check(name,fn){try{await fn();checks.push({name,passed:true});}catch(e){checks.push({name,passed:false,error:e.message});}}
async function checkReferences(page, en, enhanced) {
 const cards=page.locator('[data-publication]');
 assert.equal(await cards.locator('.figure-description [data-reference-topic]').count(),0);
 const topics=await cards.locator('.citation > summary [data-reference-topic]').allTextContents();
 assert.equal(topics.length,17);
 assert.equal(new Set(topics).size,17);
 for(const [i,card] of (await cards.all()).entries()) {
  const year=await card.getAttribute('data-year');
  assert.ok(topics[i].endsWith(', '+year));
  const summary=card.locator('.citation > summary');
  const name=(en?'Bibliographic reference':'Référence bibliographique')+topics[i];
  assert.ok((await summary.ariaSnapshot()).includes(name),name);
  assert.equal((await summary.textContent()).trim(),name);
  if(enhanced) {
   const copy=(en?'Copy reference':'Copier la référence')+topics[i];
   assert.equal(await card.getByRole('button',{name:copy,exact:true,includeHidden:true}).count(),1);
  }
 }
}
(async()=>{
 try{
  if(server)for(let i=0;i<30;i++){try{await fetch(base);break}catch{await new Promise(r=>setTimeout(r,200));}}
  browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']}:{});
  for(const width of [1280,320])for(const en of [false,true]){
   const prefix=en?'en/':'',research=en?'research.html':'recherche.html',axis=en?'area':'axe';
   const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
   const page=await ctx.newPage();
   const label=`${en?'EN':'FR'} ${width}`;
   await check(label+' keyboard link opens the EEG map description with and without JavaScript',async()=>{
    for (const javaScriptEnabled of [true,false]) {
     const context=await browser.newContext({viewport:{width,height:900},javaScriptEnabled});
     try {
      const reader=await context.newPage();
      await reader.goto(base+'/'+prefix+'index.html');
      const link=reader.locator('#featured-figure-home img + a.figure-text-link');
      await link.focus();
      await reader.keyboard.press('Enter');
      const text=reader.locator('#article-figure-2-description');
      await text.waitFor({state:'visible'});
      assert.ok(reader.url().endsWith(research+'#article-figure-2-description'));
      assert.ok(await text.evaluate(p=>p.closest('details').open&&p===document.activeElement));
      assert.match(await text.innerText(),/HandStart/);
     } finally { await context.close(); }
    }
   });
   await check(label+' researcher journey: home → theme → representative article',async()=>{
    await page.goto(base+'/'+prefix+'index.html');await page.locator('.visitor-card .card-link').nth(0).click();
    assert.ok(page.url().endsWith(research));await page.locator(`.research-nav a[href="#${axis}-3"]`).click();
    await page.locator(`#${axis}-3 .related-links a`).first().click();
    assert.ok(page.url().endsWith('publications.html#eeg-2025'));assert.ok(await page.locator('#eeg-2025').isVisible());
    assert.equal(await page.locator('#eeg-2025 .doi-link').getAttribute('href'),'https://doi.org/10.3389/fninf.2025.1521805');
   });
   await check(label+' unique reference and copy labels with topic and year',async()=>{
    await checkReferences(page,en,true);
   });
   await check(label+' filters combine, announce empty result, and direct anchors reveal papers',async()=>{
    const total=await page.locator('[data-publication]').count();
    assert.equal(total,17,'The reviewed bibliography contains 17 distinct references');
    await page.locator('#publication-topic').selectOption('accessibility');await page.locator('#publication-year').selectOption('2025');
    assert.equal(await page.locator('[data-publication]:visible').count(),0);assert.match(await page.locator('#publication-count').innerText(),/^0 /);
    await page.locator('.page-toc a[href="#eeg-2025"]').click();assert.equal(await page.locator('[data-publication]:visible').count(),total);
    await page.locator('#publication-year').selectOption('2023');assert.equal(await page.locator('[data-publication]:visible').count(),2);
    await page.locator('.publication-filters button').click();
   });
   await check(label+' active publication filters remain readable outside the select',async()=>{
    const select=page.locator('#publication-topic');
    await select.selectOption('bci');
    const chosen=await select.locator('option:checked').innerText();
    const count=page.locator('#publication-count');
    assert.ok((await count.innerText()).includes(chosen));
    assert.ok(await count.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await page.locator('.publication-filters button').click();
    assert.ok(!(await count.innerText()).includes(chosen));
   });
   await check(label+' ICMV 2026 reference is unique and available through the year filter',async()=>{
    await page.locator('#publication-year').selectOption('2026');
    assert.equal(await page.locator('[data-publication]:visible').count(),1);
    assert.equal(await page.locator('#fatigue-2026').count(),1);
    assert.ok(await page.locator('#fatigue-2026').isVisible());
    assert.match(await page.locator('#fatigue-2026 h3').innerText(),/Multi-Feature Facial Behavior Analysis for Driver Fatigue Detection/);
    await page.locator('.publication-filters button').click();
   });
   await check(label+' bibliography can be copied with keyboard',async()=>{
    await page.locator('#eeg-2025 .citation summary').focus();await page.keyboard.press('Enter');
    await page.locator('#eeg-2025 .citation-copy').focus();await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.querySelector('#eeg-2025 .copy-status').textContent.length>0);
    const copied=await page.evaluate(()=>navigator.clipboard.readText());assert.match(copied,/Gordienko/);assert.match(copied,/10\.3389\/fninf\.2025\.1521805/);
   });
   await check(label+' figure dialog: keyboard, native size, focus containment and Escape',async()=>{
    await page.goto(base+'/'+prefix+research+`#${axis}-3`);
    assert.equal(await page.locator('.figure-dialog img').count(),0,'A closed, unused dialog must not insert an empty image');
    const trigger=page.locator('#article-figure-8 [data-figure-open]');await trigger.focus();await page.keyboard.press('Enter');
    assert.ok(await page.locator('dialog[open]').isVisible());
    const figureCaption=await page.evaluate(()=>{
      const figure=document.querySelector('#article-figure-8');
      const shortCaption=figure.querySelector('figcaption').textContent.trim();
      const dialogCaption=document.querySelector('.figure-dialog-caption').textContent.trim();
      return {shortCaption,dialogCaption};
    });
    assert.equal(figureCaption.dialogCaption,figureCaption.shortCaption,'The dialog must show the short figure caption, not all expanded descriptions or controls');
    assert.ok(await page.locator('.figure-dialog img').getAttribute('alt'));
    await page.locator('.figure-dialog .figure-viewport').focus();
    await page.keyboard.press('Tab');
    const readDescription=page.locator('.figure-dialog .expanded-figure-description summary');
    assert.ok(await readDescription.evaluate(s=>s===document.activeElement),'The description must be reachable after the enlarged image');
    await page.keyboard.press('Enter');
    assert.ok(await page.locator('.figure-dialog .expanded-figure-description details').evaluate(d=>d.open));
    await page.locator('.figure-dialog img').evaluate(i=>i.decode());
    assert.equal(await page.locator('.figure-dialog img').evaluate(i=>i.naturalWidth),1417);
    await page.locator('.figure-dialog button[aria-pressed]').click();assert.equal(await page.locator('.figure-dialog button[aria-pressed]').getAttribute('aria-pressed'),'true');
    for(let i=0;i<8;i++){await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)));}
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const axe=await page.evaluate(()=>axe.run(document.querySelector('dialog'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}));assert.equal(axe.violations.length,0,JSON.stringify(axe.violations.map(v=>v.id)));
    await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);assert.ok(await trigger.evaluate(e=>e===document.activeElement));
   });
   await page.goto(base+'/'+prefix+research);
   await page.locator('.figure-collection > summary').focus();
   await page.keyboard.press('Enter');
   const figures=await page.locator('main .research-figure').all();
   await check(label+' all nine research figures are present',async()=>{
    assert.equal(figures.length,9);
    const names=await page.locator('.research-figure .figure-description > summary').allTextContents();
    assert.equal(new Set(names).size,9);
   });
   for(const figure of figures){
    const id=await figure.getAttribute('id');
    await check(`${label} ${id}: text alternative and local full-size image`,async()=>{
     const preview=figure.locator('figure > img');
     await preview.scrollIntoViewIfNeeded();
     await preview.evaluate(image=>image.decode());
     const description=figure.locator('figure > img + details.figure-description');
     await description.locator('summary').focus();
     await page.keyboard.press('Enter');
     assert.ok(await description.locator('p, ul').first().isVisible());
     const trigger=figure.locator('[data-figure-open]');
     const url=new URL(await trigger.getAttribute('href'),page.url());
     assert.equal(url.origin,new URL(page.url()).origin);
     await trigger.focus();
     await page.keyboard.press('Enter');
     const dialog=page.locator('.figure-dialog[open]');
     try{
      const image=dialog.locator('img');
      await image.evaluate(element=>element.decode());
      const zoom=dialog.locator('button[aria-pressed]');
      await zoom.focus();
      await page.keyboard.press('Enter');
      assert.equal(await zoom.getAttribute('aria-pressed'),'true');
      const metrics=await image.evaluate(element=>({url:element.currentSrc,width:element.clientWidth,natural:element.naturalWidth,height:element.naturalHeight}));
      assert.equal(metrics.url,url.href);
      const articleSizes={'article-figure-2':[1772,1759],'article-figure-8':[1417,2191]};
      const expected=articleSizes[id]||[Number(await preview.getAttribute('width')),Number(await preview.getAttribute('height'))];
      assert.deepEqual([metrics.natural,metrics.height],expected);
      assert.equal(metrics.width,metrics.natural,'Zoom must display the intrinsic image width');
      if(width===320){
       assert.ok(await dialog.locator('.figure-viewport').evaluate(element=>element.scrollWidth>element.clientWidth));
       assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
     }finally{
      if(await dialog.count())await page.keyboard.press('Escape');
     }
     assert.ok(await trigger.evaluate(link=>link===document.activeElement));
    });
   }
   await check(label+' partner journey: projects → contact form and CV',async()=>{
    await page.goto(base+'/'+prefix+'index.html');await page.locator('.visitor-card .card-link').nth(1).click();
    await page.locator('.page-toc a[href="contact.html"]').click();assert.ok(await page.locator('#contact-form').isVisible());
    const cv=await page.locator('main a[href$=".pdf"]').getAttribute('href');const r=await page.request.get(new URL(cv,page.url()).href);assert.equal(r.status(),200);assert.equal((await r.body()).subarray(0,4).toString(),'%PDF');
   });
   await check(label+' student journey: teaching → official master information',async()=>{
    await page.goto(base+'/'+prefix+'index.html');await page.locator('.visitor-card .card-link').nth(2).click();
    assert.ok(await page.locator('#master').isVisible());assert.equal(await page.locator('#master .button-primary').getAttribute('href'),'https://www.univ-paris8.fr/-Master-Technologie-et-Handicap-676-');
   });
   await check(label+' employer journey and contact subjects',async()=>{
    await page.goto(base+'/'+prefix+'index.html');
    const calendar=en?'teaching.html#companies':'enseignement.html#entreprises';
    const cards=page.locator('.visitor-grid .visitor-card');
    assert.equal(await cards.count(),4);
    const columns=await page.locator('.visitor-grid').evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length);
    assert.equal(columns,width===320?1:2);
    await cards.locator(`a[href="${calendar}"]`).click();
    assert.ok(page.url().endsWith(calendar));
    const table=page.locator('.placement-table');
    assert.equal(await table.locator('thead th[scope=col]').count(),4);
    assert.equal(await table.locator('tbody th[scope=row]').count(),4);
    const select=page.getByRole('combobox',{name:en?/Subject/:/Objet/});
    for(const reason of ['entreprise','association']){
     if(reason==='association') await page.goto(base+'/'+prefix+calendar);
     await page.locator('main a[href="contact.html?motif='+reason+'#contact-form"]').click();
     assert.equal(new URL(page.url()).hash,'#contact-form');
     assert.equal(await select.inputValue(),reason);
    }
    for(const reason of ['collaboration','partenariat','candidature','association','autre','unknown']){
     await page.goto(base+'/'+prefix+'contact.html?motif='+reason);
     assert.equal(await select.inputValue(),reason==='unknown'?'':reason);
    }
   });
   await check(label+' site map leads to the academic profile, research and full CV',async()=>{
    const profile=en?'profile.html':'parcours.html';
    await page.goto(base+'/'+prefix+(en?'site-map.html':'plan-du-site.html'));
    assert.equal(await page.locator('main a[href^="'+profile+'#media"]').count(),0);
    await page.locator('main a[href="'+profile+'"]').press('Enter');
    assert.ok(page.url().endsWith('/'+prefix+profile));
    assert.equal(await page.locator('main [data-copy-bio], main [data-bio-status]').count(),0);
    assert.doesNotMatch(await page.locator('main').innerText(),/\b(?:50|150) (?:mots|words)\b/i);
    assert.ok(await page.locator('main a[href="'+research+'#'+axis+'-3"]').isVisible());
    assert.ok(await page.locator('main a[href$=".pdf"]').isVisible());
    await page.locator('main a[href="cv.html"]').press('Enter');
    assert.ok(page.url().endsWith('/'+prefix+'cv.html'));
    assert.ok(await page.locator('main h1').isVisible());
   });
   await check(label+' language switch preserves corresponding page',async()=>{
    for(const file of ['index.html',research,'publications.html',en?'projects.html':'projets.html',en?'teaching.html':'enseignement.html',en?'profile.html':'parcours.html','contact.html']){
     await page.goto(base+'/'+prefix+file);await page.locator('.lang-link').click();assert.equal(await page.locator('html').getAttribute('lang'),en?'fr':'en');
     await page.locator('.lang-link').click();assert.equal(await page.locator('html').getAttribute('lang'),en?'en':'fr');
    }
   });
   await ctx.close();
  }
  for(const en of [false,true]){
   const prefix=en?'en/':'', language=en?'EN':'FR';
   const ctx=await browser.newContext({viewport:{width:641,height:900},reducedMotion:'reduce'});
   const page=await ctx.newPage();
   await check(language+' research links stay clear of the floating back-to-top link',async()=>{
    const mobile=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    try{
     await mobile.goto(base+'/'+(en?'en/research.html#area-2':'recherche.html#axe-2'));
     const back=mobile.locator('.back-to-top');
     await back.waitFor({state:'visible'});
     for(const size of ['100','200']){
      if(size==='200'){
       await mobile.locator('.reading-tools > summary').click();
       await mobile.locator('#reading-size').selectOption(size);
       await mobile.locator('main .related-links').first().scrollIntoViewIfNeeded();
       await back.waitFor({state:'visible'});
      }
      for(const width of [390,320,768,833,960,1121,1440]){
       await mobile.setViewportSize({width,height:844});
       const edge=(await back.boundingBox()).x;
       // A visitor may stop scrolling with any one of these links beside the arrow.
       const links=await mobile.locator('main .related-links a').evaluateAll(items=>items.map(a=>({
        text:a.innerText,right:a.getBoundingClientRect().right,overflow:a.scrollWidth>a.clientWidth+1
       })));
       assert.ok(links.length>=3);
       for(const link of links)assert.ok(link.right<=edge && !link.overflow,
        width+'px at '+size+'%: '+link.text+' (right '+link.right+', button starts at '+edge+')');
      }
     }
    }finally{await mobile.close()}
   });
   await check(language+' enlarged text keeps the introduction, news and EEG stages readable',async()=>{
    await page.goto(base+'/'+prefix+'index.html');
    await page.locator('.reading-tools > summary').click();
    await page.locator('#reading-size').selectOption('200');
    await page.locator('#reading-space').check();
    // Check inside the grids. A very narrow column can still fit the viewport.
    for(const width of [641,768,833]){
     await page.setViewportSize({width,height:900});
     const widths=await page.locator('.hero-lead, .dated-news li > p').evaluateAll(nodes=>
      nodes.map(n=>Math.round(n.getBoundingClientRect().width)));
     assert.equal(widths.length,4);
     const headings=await page.locator('.theme-grid h3').evaluateAll(nodes=>nodes.map(n=>n.clientWidth));
     assert.ok(headings.length && headings.every(w=>w>=width*0.75),'Narrow research headings: '+headings);
     assert.ok(widths.every(w=>w>=width*0.75),width+'px: '+widths.join(', '));
    }
    await page.goto(base+'/'+prefix+(en?'research.html':'recherche.html'));
    assert.equal(await page.locator('html').getAttribute('data-reading-size'),'200');
    const stages=await page.locator('.flow-node').evaluateAll(nodes=>nodes.map(n=>n.clientWidth));
    assert.equal(stages.length,5);
    assert.ok(stages.every(w=>w>=600),'Narrow EEG stages: '+stages.join(', '));
   });
   await check(language+' topic guidance and draft warning work when switching language',async()=>{
    await page.setViewportSize({width:320,height:900});
    const url=base+'/'+prefix+'contact.html?motif=partenariat#contact-form';
    await page.goto(url);
    const select=page.locator('#contact-subject'), message=page.locator('#contact-message');
    assert.equal(await select.inputValue(),'partenariat');
    assert.ok(await page.locator('#subject-help [data-topic="partenariat"]').isVisible());
    for(const topic of ['candidature','collaboration','entreprise','association','autre','partenariat']){
     await select.selectOption(topic);
     const help=page.locator('#subject-help span:visible');
     assert.equal(await help.count(),1);
     assert.equal(await help.getAttribute('data-topic'),topic);
     assert.ok(await help.evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
    }
    const draft='Private draft / brouillon';
    await message.fill(draft);
    const switcher=page.locator('header .lang-link');
    const target=base+'/'+(en?'':'en/')+'contact.html?motif=partenariat#contact-form';
    assert.equal(await switcher.evaluate(a=>a.href),target);
    const dialogs=[];
    page.on('dialog',async dialog=>{
     dialogs.push([dialog.type(),dialog.message()]);
     if(dialogs.length===1) await dialog.dismiss(); else await dialog.accept();
    });
    await switcher.press('Enter');
    assert.equal(page.url(),url);
    assert.equal(await message.inputValue(),draft);
    await page.locator('.mobile-menu-toggle').press('Enter');
    const mobile=page.locator('.mobile-panel a[hreflang]');
    assert.equal(await mobile.evaluate(a=>a.href),target);
    await mobile.focus();
    await Promise.all([page.waitForURL(target),page.keyboard.press('Enter')]);
    assert.deepEqual(dialogs.map(d=>d[0]),['confirm','confirm']);
    for(const [,text] of dialogs) assert.match(text,en?/clear the text/:/effacera le texte/);
    assert.equal(await message.inputValue(),'');
    assert.equal(await select.inputValue(),'partenariat');
    assert.equal(await page.locator('html').getAttribute('lang'),en?'fr':'en');
   });
   await ctx.close();
  }
  for(const en of [false,true]){
   const prefix=en?'en/':'',ctx=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}}),page=await ctx.newPage();
   await check((en?'EN':'FR')+' no-JavaScript bibliography and figures',async()=>{
    await page.goto(base+'/'+prefix+'publications.html');const total=await page.locator('[data-publication]').count();assert.equal(total,17);assert.equal(await page.locator('[data-publication]:visible').count(),total);assert.equal(await page.locator('.publication-filters').count(),0);assert.ok(await page.locator('#fatigue-2026').isVisible());
    await checkReferences(page,en,false);
    await page.locator('#eeg-2025 .citation summary').click();assert.ok(await page.locator('#eeg-2025 [data-citation]').isVisible());
    await page.goto(base+'/'+prefix+(en?'research.html':'recherche.html'));await page.locator('#article-figure-8 [data-figure-open]').click();assert.match(page.url(),/fninf-19-1521805-g0008.webp$/);
   });
   await check((en?'EN':'FR')+' no-script applications, contact and confirmation',async()=>{
    await page.goto(base+'/'+prefix+'index.html');
    const details=page.locator(en?'#applications details':'#candidatures details');
    assert.equal(await details.getAttribute('open'),null);
    await details.locator('summary').press('Enter');
    assert.ok(await details.locator('.application-guidance').isVisible());
    await page.goto(base+'/'+prefix+'contact.html?motif=entreprise');
    const form=page.locator('[data-contact-form]');
    assert.equal(await form.locator('select[name=subject] option').count(),7);
    const receipt=prefix+(en?'thank-you.html':'merci.html');
    const target='https://anisrojbi.fr/'+receipt;
    assert.equal(await form.locator('[name=_next]').getAttribute('value'),target);
    const endpoint=await form.getAttribute('action');
    const contactURL=page.url();
    assert.match(await form.locator('noscript').innerText(),en ? /Back button/ : /bouton Retour/);
    // Keep the native keyboard submission. Intercept every POST in this page,
    // even if a future regression changes the action. Never forward test data.
    assert.equal(endpoint,'https://formspree.io/f/mwlpbykp');
    assert.equal((await form.getAttribute('method')).toUpperCase(),'POST');
    const requests=[];
    let status;
    await page.route('**/*',async route=>{
     const request=route.request();
     if(request.url()===endpoint && request.method()==='POST'){
      requests.push(request);
      if(status===303) return route.fulfill({status,headers:{Location:base+'/'+receipt}});
      return route.fulfill({status,contentType:'text/plain',body:'Simulated response '+status});
     }
     if(request.method()==='GET' && new URL(request.url()).origin===new URL(base).origin)
      return route.continue();
     return route.abort();
    });
    const submit=form.locator('[type=submit]');
    const message='Intercepted in the browser. Essai été & +';
    for (status of [422,200,303]){
     const destination=status===303 ? base+'/'+receipt : endpoint;
     const before=requests.length;
     await form.locator('[name=name]').fill('Local test');
     await form.locator('[name=email]').fill('test@example.org');
     await form.locator('[name=subject]').selectOption('entreprise');
     assert.ok(await form.locator('#subject-help [data-topic="entreprise"]').isVisible());
     await form.locator('[name=message]').fill(message);
     // From the message, Tab visits the privacy link and then Send.
     await page.keyboard.press('Tab');
     assert.ok(await form.locator('a[href]').evaluate(link=>link===document.activeElement));
     await page.keyboard.press('Tab');
     assert.ok(await submit.evaluate(button=>document.activeElement===button));
     // Listen before pressing Enter, separately observing the POST and the
     // resulting document. A timeout now identifies the missing event.
     const [response]=await Promise.all([
      page.waitForResponse(endpoint),
      page.waitForURL(destination),
      page.keyboard.press('Enter')
     ]);
     assert.equal(requests.length,before+1,'Expected exactly one intercepted POST');
     const request=requests[before];
     assert.equal(response.status(),status);
     assert.equal(response.request(),request);
     assert.ok(request.isNavigationRequest());
     assert.match(request.headers()['content-type'],/^application\/x-www-form-urlencoded/);
     const submission=new URLSearchParams(request.postData());
     assert.deepEqual([...submission.keys()].sort(),['_gotcha','_language','_next','email','message','name','organization','subject']);
     assert.equal(submission.get('_language'),en ? 'en' : 'fr');
     assert.equal(submission.get('_next'),target);
     assert.equal(submission.get('subject'),'entreprise');
     assert.equal(submission.get('name'),'Local test');
     assert.equal(submission.get('email'),'test@example.org');
     assert.equal(submission.get('message'),message);
     assert.equal(submission.get('organization'),'');
     assert.equal(submission.get('_gotcha'),'');
     if(status!==303){
      assert.equal((await page.locator('body').innerText()).trim(),'Simulated response '+status);
      await page.goBack();
      assert.equal(page.url(),contactURL);
      assert.ok(await form.isVisible());
      assert.equal(await form.locator('[name=message]').inputValue(),message);
      assert.equal(await form.locator('[name=subject]').inputValue(),'entreprise');
     }else{
      assert.equal(request.redirectedTo()?.method(),'GET');
      assert.equal(request.redirectedTo()?.url(),destination);
      assert.equal(await page.locator('html').getAttribute('lang'),en?'en':'fr');
     }
     console.log(prefix+'contact.html: intercepted one native POST, HTTP '+status+' verified');
    }
    assert.ok(await page.locator(`main a[href="${en ? '/en/' : '/'}"]`).first().isVisible());
    assert.ok(await page.locator('main a[href="contact.html"]').last().isVisible());
   });await ctx.close();
  }
  const noScript=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
  const noScriptPage=await noScript.newPage();
  const allPages=fs.readdirSync(root).filter(f=>f.endsWith('.html')).concat(fs.readdirSync(path.join(root,'en')).filter(f=>f.endsWith('.html')).map(f=>'en/'+f));
  for(const file of allPages) {
   await check(file+' essential content remains available without JavaScript',async()=>{
    const response=await noScriptPage.goto(base+'/'+file);
    assert.equal(response.status(),200,'The requested HTML document must be served successfully');
    // Check the actual bytes used for each journey, including both forms,
    // profiles and confirmations, not just the deployment's home page.
    assert.ok((await response.body()).equals(fs.readFileSync(path.join(root,file))),
      file+' does not match the checked-out revision');
    // A cached CV or biography can outlive its HTML source at the same URL.
    // Check the download reached by the visitor, including the language.
    if (['cv.html','en/cv.html','biographie.html','en/biography.html'].includes(file)) {
     const href=await noScriptPage.locator('.document-prose a[href$=".pdf"]').getAttribute('href');
     const pdf=new URL(href,noScriptPage.url());
     assert.equal(pdf.origin,new URL(base).origin);
     assert.match(pdf.pathname,/^\/assets\/docs\/[a-zA-Z0-9_-]+\.pdf$/);
     assert.ok(pdf.pathname.includes(file.startsWith('en/') ? '_EN_' : '_FR_'));
     const download=await noScriptPage.request.get(pdf.href,{maxRedirects:0});
     assert.equal(download.status(),200);
     const bytes=await download.body();
     assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
     assert.ok(bytes.equals(fs.readFileSync(path.join(root,pdf.pathname.slice(1)))),
       pdf.pathname+' does not match the checked-out revision');
     console.log(file+': verified '+pdf.pathname+' ('+bytes.length+' bytes)');
    }
    if(file==='404.html') {
     assert.match(await noScriptPage.title(),/Page introuvable/);
     assert.match(await noScriptPage.locator('meta[name="robots"]').getAttribute('content'),/noindex/);
    } else {
     const canonicalPath=file==='index.html'?'':file==='en/index.html'?'en/':file;
     assert.equal(await noScriptPage.locator('link[rel="canonical"]').getAttribute('href'),'https://anisrojbi.fr/'+canonicalPath,'The response must be the corresponding page, not a fallback error document');
    }
    assert.ok(await noScriptPage.locator('main').isVisible());
    assert.equal(await noScriptPage.locator('h1:visible').count(),1);
    assert.ok((await noScriptPage.locator('main').innerText()).trim().length>20);
    // A definition-only glossary can have no links inside main; navigation
    // in the header or footer must remain available without scripting too.
    assert.ok(await noScriptPage.locator('header a:visible, main a:visible, footer a:visible').count()>0);
    await noScriptPage.keyboard.press('Tab');
    assert.ok(await noScriptPage.locator('.skip-link').evaluate(el => el === document.activeElement));
    await noScriptPage.keyboard.press('Enter');
    assert.ok(await noScriptPage.locator('main').evaluate(el => el === document.activeElement));
    if (file !== '404.html') {
      const switcher=noScriptPage.locator('.lang-link');
      const language=await switcher.getAttribute('hreflang');
      const equivalent=await noScriptPage.locator('link[rel="alternate"][hreflang="'+language+'"]').getAttribute('href');
      await switcher.click();
      assert.equal(await noScriptPage.locator('html').getAttribute('lang'), language);
      assert.equal(await noScriptPage.locator('link[rel="canonical"]').getAttribute('href'), equivalent);
    }
   });
  }
  await noScript.close();
 }catch(e){runError=e.message;throw e;}
 finally{await browser?.close();server?.kill();fs.mkdirSync(path.join(root,'test-output'),{recursive:true});const result={base,checks,error:runError,passed:checks.length>0&&!runError&&checks.every(c=>c.passed)};fs.writeFileSync(path.join(root,'test-output/ux-results.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(!result.passed)process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1});
