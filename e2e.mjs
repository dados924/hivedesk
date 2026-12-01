import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setViewport({width:1280,height:850});
const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
p.on('dialog',async d=>{console.log('DIALOG',d.message().slice(0,100));await d.accept()});
await p.evaluateOnNewDocument(()=>{localStorage.hd_seen=1});await p.goto('https://hivedesk.mohre-apps.workers.dev/',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,2500));await p.screenshot({path:'/tmp/hd2/s1-hero.png'});
const w0=ms=>new Promise(r=>setTimeout(r,ms));const click=async s=>{await p.evaluate(s=>document.querySelector(s).click(),s)};
// send
await p.evaluate(()=>document.querySelector('#desk').scrollIntoView());await new Promise(r=>setTimeout(r,1200));
await p.type('#txt','VPN keeps dropping when I work from home');await click('#send');
await p.waitForFunction(()=>document.querySelectorAll('.q').length>=1,{timeout:40000});
// add connector via UI
await p.evaluate(()=>document.querySelector('#settings').scrollIntoView());
await click('[data-t="Connectors"]');await new Promise(r=>setTimeout(r,500));
await p.type('#cn','GitHub API');await p.type('#cb','https://api.ipify.org');await p.select('#ca','header');await p.type('#ch','x-hivedesk-demo');await p.type('#cs','test-token-123');await p.type('#cp','/?format=json');
await click('#addc');
await p.waitForSelector('#mf0');await p.type('#mf0','correct horse battery');await p.type('#mf1','correct horse battery');await click('#mok');
await p.waitForFunction(()=>document.querySelector('.conn'),{timeout:15000});console.log('connector saved');
// approve
await p.evaluate(()=>document.querySelector('#desk').scrollIntoView());
await click('[data-a="approve"]');
await p.waitForFunction(()=>/closed|handoff/.test(document.querySelector('.q .m').textContent),{timeout:40000});
console.log('ticket state:',await p.evaluate(()=>document.querySelector('.q .m').textContent));
console.log('board:',await p.evaluate(()=>[...document.querySelectorAll('.msg .b')].slice(0,2).map(e=>e.textContent)));
await click('[data-open]');await p.waitForSelector('#drawer.on aside .tl .tli');console.log('drawer timeline items:',await p.evaluate(()=>document.querySelectorAll('#drawer .tli').length));await p.screenshot({path:'/tmp/hd2/u-drawer.png'});await p.keyboard.press('Escape');await w0(500);
// burst 10
await click('#burst');await p.waitForFunction(()=>document.querySelectorAll('.q').length>=11,{timeout:110000});
// sleep / wake
await click('#sleep');await new Promise(r=>setTimeout(r,1500));const sl=await p.evaluate(()=>document.querySelectorAll('.s-sleep').length);await click('#wake');await new Promise(r=>setTimeout(r,1500));
console.log('slept',sl,'after wake',await p.evaluate(()=>document.querySelectorAll('.s-sleep').length));
// reload persistence + vault locked prompt
await p.reload({waitUntil:'networkidle2'});console.log('tickets after reload',await p.evaluate(()=>document.querySelectorAll('.q').length));
await p.evaluate(()=>document.querySelector('#desk').scrollIntoView());await new Promise(r=>setTimeout(r,1500));await p.screenshot({path:'/tmp/hd2/s2-desk.png'});await p.evaluate(()=>document.querySelector('#queue').scrollIntoView());await new Promise(r=>setTimeout(r,1200));await p.screenshot({path:'/tmp/hd2/s6-closed.png'});
await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight*.45));await new Promise(r=>setTimeout(r,2500));await p.screenshot({path:'/tmp/hd2/s3-swarm.png'});
await p.evaluate(()=>document.querySelector('#settings').scrollIntoView());await new Promise(r=>setTimeout(r,1500));await p.screenshot({path:'/tmp/hd2/s4-settings.png'});
await p.setViewport({width:390,height:844,isMobile:true,deviceScaleFactor:2});await p.reload({waitUntil:'networkidle2'});await new Promise(r=>setTimeout(r,2500));await p.screenshot({path:'/tmp/hd2/s5-mobile.png'});
console.log('ERRORS',errs);await b.close();
