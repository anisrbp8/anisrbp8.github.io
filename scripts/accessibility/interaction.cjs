// Complement axe with interaction, preference persistence and native fallback checks.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '../..');
const server = spawn('python3', ['-m','http.server','8880','--bind','127.0.0.1','--directory',root], {stdio:'ignore'});
const checks = [];
const record = (test, passed, detail) => checks.push({test,passed,detail});
(async () => {
 let browser, runError = null;
 try {
  for(let i=0;i<30;i++){try{await fetch('http://127.0.0.1:8880');break;}catch{await new Promise(r=>setTimeout(r,200));}}
  browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']} : {});
  const page=await browser.newPage({viewport:{width:320,height:900}});
  for(const file of ['index.html','en/index.html']) {
   await page.goto('http://127.0.0.1:8880/'+file);
   const images=await page.evaluate(async()=>Promise.all([...document.images].filter(i=>i.getAttribute('src')||i.getAttribute('srcset')).map(async i=>{i.loading='eager';try{await i.decode();return i.naturalWidth>0;}catch{return false;}})));
   record(file+' images decode',images.every(Boolean));
   const menuToggle=page.locator('.mobile-menu-toggle');
   await menuToggle.focus();await page.keyboard.press('Enter');await page.keyboard.press('Tab');
   record(file+' mobile navigation links receive focus',await page.evaluate(()=>document.activeElement.matches('.mobile-panel a')));
   await page.keyboard.press('Escape');
   record(file+' menu closes and focus returns',await page.evaluate(()=>{
    const button=document.querySelector('.mobile-menu-toggle');
    const panel=document.querySelector('.mobile-panel');
    return button?.getAttribute('aria-expanded')==='false' && panel?.hidden===true && document.activeElement===button;
   }));
   await menuToggle.click();
   await page.locator('.mobile-panel a').last().focus();
   await page.keyboard.press('Tab');
   record(file+' tabbing out closes the menu without obscuring or moving the next focus target',await page.evaluate(()=>{
    const e=document.activeElement,r=e.getBoundingClientRect();
    const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return document.querySelector('.mobile-panel').hidden===true && e.matches('.utility-links a') && (top===e || e.contains(top));
   }));
   const returnLink = page.locator('.back-to-top');
   await page.evaluate(() => window.scrollTo(0, 160));
   await returnLink.waitFor({state:'visible'});
   await returnLink.focus();
   await page.keyboard.press('Enter');
   await returnLink.waitFor({state:'hidden'});
   record(file+' back-to-top returns keyboard focus to the header',
     await page.evaluate(() => document.activeElement.id === 'page-top'));

   // A viewport switch must not strand focus in links hidden by the desktop layout.
   await menuToggle.click();
   await page.locator('.mobile-panel a').first().focus();
   await page.setViewportSize({width:1280,height:900});
   // The matchMedia change event may run after the viewport update resolves.
   // Check the settled browser state instead of racing that event.
   const desktopFocusRestored = await page.waitForFunction(() =>
    document.activeElement?.matches('.desktop-nav a') &&
    document.querySelector('.mobile-panel')?.hidden === true,
    null, {timeout: 5000}
   ).then(() => true, () => false);
   record(file+' resizing to desktop restores visible keyboard focus', desktopFocusRestored);
   await page.locator('.desktop-nav a').nth(2).focus();
   await page.setViewportSize({width:320,height:900});
   record(file+' resizing to mobile keeps keyboard focus on the menu button',
    await page.waitForFunction(()=>document.activeElement?.matches('.mobile-menu-toggle'),null,{timeout:5000}).then(()=>true,()=>false));
   await page.locator('.reading-tools summary').focus();await page.keyboard.press('Enter');await page.keyboard.press('Tab');
   record(file+' reading controls reachable with keyboard',await page.evaluate(()=>document.activeElement.id==='reading-theme'));
   for (const size of ['125','200']) {
    await page.locator('#reading-size').selectOption(size);
    await menuToggle.click();
    await page.locator('.mobile-panel a').first().focus();
    record(file+' '+size+' percent text keeps the open menu inside the small viewport',
     await page.locator('.mobile-panel').evaluate(panel=>{
      const r=panel.getBoundingClientRect();
      return !panel.hidden && r.left>=0 && r.right<=innerWidth;
     }));
    // The text-size preference still requires the mobile menu after widening.
    await page.evaluate(()=>{
     window.testNavigationLayoutSettled=new Promise(resolve=>
      matchMedia('(max-width: 70rem)').addEventListener('change',()=>requestAnimationFrame(resolve),{once:true}));
    });
    await page.setViewportSize({width:1280,height:900});
    await page.evaluate(()=>window.testNavigationLayoutSettled);
    record(file+' '+size+' percent text preserves visible menu focus after widening',
     await page.evaluate(()=>{
      const active=document.activeElement, panel=document.querySelector('.mobile-panel');
      return active.matches('.mobile-panel a') && !panel.hidden && active.getClientRects().length>0;
     }));
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:320,height:900});
    await page.waitForFunction(()=>matchMedia('(max-width: 70rem)').matches===true);
   }
   await page.locator('#reading-reset').click();
   await page.locator('#reading-theme').selectOption('dark');await page.reload();
   record(file+' reading preference survives reload',await page.evaluate(()=>document.documentElement.dataset.readingTheme==='dark'));
   await page.locator('.reading-tools summary').click();await page.locator('#reading-reset').click();
   record(file+' live status after reset',await page.locator('#reading-status').innerText()!=='');
   await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
   await page.keyboard.press('Tab');
   await page.locator('.mobile-menu-toggle').focus();
   record(file+' forced colours focus is outlined',await page.evaluate(()=>{const s=getComputedStyle(document.activeElement);return s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=3;}));
   await page.emulateMedia({forcedColors:'none'});
  }
  // Test reflow while the user is still on the control that changed the layout.
  for (const file of ['parcours.html','en/profile.html']) {
   const reader=await browser.newPage({viewport:{width:320,height:640}});
   await reader.goto('http://127.0.0.1:8880/'+file);
   const activeVisible=id=>reader.waitForFunction(id=>{
    const active=document.activeElement,box=active.getBoundingClientRect();
    return active.id===id && box.top>=0 && box.bottom<=innerHeight;
   },id,{timeout:3500}).then(()=>true,()=>false);
   await reader.locator('.reading-tools summary').press('Enter');
   record(file+' reading status is exposed before the first preference change',
    await reader.locator('.reading-tools').getByRole('status').count()===1
    && await reader.locator('#reading-status').getAttribute('aria-live')==='polite');
   await reader.locator('#reading-size').press('End');
   record(file+' enlarged text retains visible keyboard focus',
    await reader.locator('#reading-size').inputValue()==='200' && await activeVisible('reading-size'));
   record(file+' profile details use the available width at 320px and 200%',
    await reader.locator('.profile-aside h2').evaluateAll(headings=>headings.length===2 && headings.every(h=>h.clientWidth>=innerWidth*0.75)));
   await reader.setViewportSize({width:1121,height:800});
   record(file+' at 200% the job heading fits next to its date',
    await reader.locator('.career-item h3').first().evaluate(h=>h.clientWidth>=innerWidth/2));
   await reader.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
   await reader.locator('.back-to-top').waitFor({state:'visible'});
   record(file+' full footer clears the floating link',await reader.evaluate(()=>
    document.querySelector('.footer-bottom').getBoundingClientRect().bottom<=
    document.querySelector('.back-to-top').getBoundingClientRect().top));
   await reader.setViewportSize({width:640,height:200});
   await reader.locator('.mobile-menu-toggle').press('Enter');
   await reader.keyboard.press('Tab');
   record(file+' first navigation link fits in the short menu',await reader.evaluate(()=>{
    const link=document.activeElement;
    return link.matches('.mobile-panel a') && link.offsetHeight<=link.closest('.mobile-panel').clientHeight;
   }));
   await reader.keyboard.press('Escape');
   await reader.setViewportSize({width:320,height:640});
   await reader.locator('#reading-space').press('Space');
   await reader.keyboard.press('Tab');
   await reader.keyboard.press('Enter');
   record(file+' reset retains visible keyboard focus',await activeVisible('reading-reset'));
   await reader.close();
  }
  // Contact form: verify native validation and accessible feedback without sending real messages.
  for (const file of ['contact.html','en/contact.html']) {
   const formPage=await browser.newPage({viewport:{width:320,height:900}});
   await formPage.route('https://formspree.io/**', route=>route.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
   await formPage.goto('http://127.0.0.1:8880/'+file);
   const contactForm=formPage.locator('form[data-contact-form]');
   const email=contactForm.locator('input[name="email"]');
   record(file+' untouched fields have no premature error state',
    await contactForm.locator('[aria-invalid="true"],.form-field-error').count()===0
    && await email.evaluate(e=>getComputedStyle(e).borderColor!=='rgb(141, 30, 30)'));
   record(file+' required fields are enforced natively',await contactForm.evaluate(f=>!f.checkValidity()));
   record(file+' invalid fields have persistent associated explanations',
    await contactForm.locator('.form-field-error').count()===4
    && await contactForm.locator('textarea[name="message"]').getAttribute('aria-describedby')==='message-help contact-message-error');
   await contactForm.locator('input[name="name"]').fill('Accessibility Test');
   await email.fill('not-an-email');
   await contactForm.locator('select[name="subject"]').selectOption('autre');
   await contactForm.locator('textarea[name="message"]').fill('Form accessibility test');
   record(file+' invalid email is rejected natively',await email.evaluate(el=>!el.checkValidity()));
   await email.fill('test@example.org');
   record(file+' correcting values removes errors but retains help',
    await contactForm.locator('.form-field-error').count()===0
    && await contactForm.locator('textarea[name="message"]').getAttribute('aria-describedby')==='message-help');
   await contactForm.locator('button[type="submit"]').click();
   const status=contactForm.locator('[data-form-status]');
   const alert=contactForm.locator('[data-form-alert]');
   await formPage.waitForFunction(() => document.querySelector('[data-form-status]')?.classList.contains('is-success'), null, {timeout:5000});
   record(file+' successful submit announces status and keeps focus on the submit button',
    await status.evaluate(el=>el.classList.contains('is-success') && el.getAttribute('role')==='status')
    && await contactForm.locator('button[type="submit"]').evaluate(el=>document.activeElement===el));
   const receipt = contactForm.getByRole('link', {name: file.startsWith('en/') ? 'View the confirmation page' : 'Voir la page de confirmation'});
   record(file+' shows the local receipt after confirmed delivery',
    await receipt.isVisible() && await receipt.getAttribute('href')===(file.startsWith('en/') ? 'thank-you.html' : 'merci.html'));
   // Both failures are intercepted locally: no contact message is sent.
   for (const failure of ['server','network']) {
    await formPage.unroute('https://formspree.io/**');
    await formPage.route('https://formspree.io/**',route=>failure==='server'
     ? route.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'})
     : route.abort('failed'));
    await contactForm.locator('input[name="name"]').fill('Accessibility Test');
    await email.fill('test@example.org');
    await contactForm.locator('select[name="subject"]').selectOption('autre');
    await contactForm.locator('textarea[name="message"]').fill('Local intercepted accessibility check');
    await contactForm.locator('button[type="submit"]').click();
    await formPage.waitForFunction(()=>document.querySelector('[data-form-alert]')?.classList.contains('is-error'),null,{timeout:5000});
    record(file+' '+failure+' error is announced, preserves text and allows retry',
     await alert.evaluate(el=>el.textContent.length>0 && el.getAttribute('role')==='alert')
     && await contactForm.locator('button[type="submit"]').evaluate(el=>document.activeElement===el)
     && await contactForm.locator('textarea[name="message"]').inputValue()==='Local intercepted accessibility check'
     && await contactForm.locator('button[type="submit"]').isEnabled());
   }
   // Some intermediaries return HTTP 200 with an HTML page instead of a delivery receipt.
   await formPage.unroute('https://formspree.io/**');
   await formPage.route('https://formspree.io/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<p>Sign in</p>'}));
   await contactForm.locator('button[type="submit"]').click();
   await formPage.waitForFunction(()=>document.querySelector('[data-form-alert]').classList.contains('is-error'));
   record(file+' a 200 HTML response cannot erase the draft or announce success',
    await contactForm.locator('textarea').inputValue()==='Local intercepted accessibility check' && await alert.evaluate(e=>e.getAttribute('role')==='alert' && e.textContent.length>0));
   await formPage.unroute('https://formspree.io/**');
   await formPage.route('https://formspree.io/**',route=>route.fulfill({status:422,json:{errors:[{field:'email',code:'TYPE_EMAIL'}]}}));
   await contactForm.locator('button[type="submit"]').click();
   await formPage.waitForFunction(()=>document.querySelector('[name="email"]').getAttribute('aria-invalid')==='true');
   record(file+' a service-side rejection identifies and focuses the affected field',
    await email.evaluate(e=>document.activeElement===e && e.getAttribute('aria-describedby').split(/\s+/).some(id=>id===e.id+'-error' && document.getElementById(id)?.textContent)));
   await email.fill('revised@example.org');
   await formPage.unroute('https://formspree.io/**');
   let accept;
   const pending=new Promise(resolve=>{accept=resolve;});
   await formPage.route('https://formspree.io/**',async route=>{await pending;await route.fulfill({status:200,json:{next:'/thanks'}});});
   await contactForm.locator('button[type="submit"]').click();
   await contactForm.locator('textarea').fill('Edited while waiting for confirmation');
   accept();
   await formPage.waitForFunction(()=>document.querySelector('[data-form-status]').classList.contains('is-success'));
   record(file+' a confirmed submission preserves edits made in flight',
    await contactForm.locator('textarea').inputValue()==='Edited while waiting for confirmation');
   await contactForm.locator('textarea').fill('Local intercepted accessibility check');
   // Test the actual abort timer with virtual time and a local fetch stub.
   await formPage.clock.install();
   await formPage.evaluate(()=>{
    window.testContactRequests=0;
    window.fetch=(_url,options)=>new Promise((_resolve,reject)=>{
     window.testContactRequests++;
     options.signal.addEventListener('abort',()=>reject(new DOMException('Timed out','AbortError')),{once:true});
    });
   });
   await contactForm.evaluate(f=>{f.requestSubmit();f.requestSubmit();});
   record(file+' repeated submit starts only one request',await formPage.evaluate(()=>window.testContactRequests===1));
   await formPage.clock.fastForward(30001);
   await formPage.waitForFunction(()=>document.querySelector('[data-form-alert]').classList.contains('is-error'));
   record(file+' timeout preserves the draft and restores the submit button',
    await contactForm.locator('textarea[name="message"]').inputValue()==='Local intercepted accessibility check'
    && await contactForm.locator('button[type="submit"]').isEnabled()
    && await alert.evaluate(e=>e.getAttribute('role')==='alert' && e.textContent.length>0));
   await formPage.close();
  }
  const fallback=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
  await fallback.goto('http://127.0.0.1:8880');await fallback.locator('.mobile-menu summary').focus();await fallback.keyboard.press('Enter');await fallback.keyboard.press('Tab');
  record('Native mobile navigation works without JavaScript',await fallback.locator('.mobile-panel a').first().evaluate(e=>document.activeElement===e));
  await fallback.locator('.reading-tools summary').click();
  record('No-JavaScript reading control explanation is visible',await fallback.locator('#reading-fallback').isVisible());
  record('Reading controls that need JavaScript are absent from the fallback tab order',await fallback.locator('#reading-theme').isHidden());
 }catch(e){runError=e.message;console.error(e);process.exitCode=1;}finally{
  const result={checks,error:runError,passed:checks.length>0&&!runError&&checks.every(x=>x.passed)};
  fs.mkdirSync(path.join(root,'test-output'),{recursive:true});
  fs.writeFileSync(path.join(root,'test-output/interaction-results.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
  if(!result.passed)process.exitCode=1;
  await browser?.close();server.kill();
 }
})();
