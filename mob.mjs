import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:3});
const w=ms=>new Promise(r=>setTimeout(r,ms));
await p.goto('https://hivedesk.mohre-apps.workers.dev/',{waitUntil:'networkidle2'});await w(2000);
const meas=async()=>{const a=await p.evaluate(()=>window.__scene.status());await w(3000);const c=await p.evaluate(()=>window.__scene.status());return{...c,fps:((c.frames-a.frames)/3).toFixed(1)}};
console.log('AUTO(phone):',JSON.stringify(await meas()));
await p.screenshot({path:'/tmp/hd2/mob-low.png'});
await p.evaluate(()=>document.querySelector('#settings').scrollIntoView());await w(500);
await p.evaluate(()=>document.querySelector('[data-t="Customize"]').click());await w(300);
await p.select('#spw','high');await w(800);console.log('HIGH:',JSON.stringify(await meas()));
await p.select('#spw','low');await w(800);console.log('LOW:',JSON.stringify(await meas()));
// phone flow: send, approve
await p.evaluate(()=>document.querySelector('#desk').scrollIntoView());await p.type('#txt','Wi-Fi is slow on the 3rd floor');await p.evaluate(()=>document.querySelector('#send').click());
await p.waitForFunction(()=>document.querySelector('.q'),{timeout:40000});await p.evaluate(()=>document.querySelector('[data-a="approve"]').click());await p.waitForFunction(()=>/handoff|closed/.test(document.querySelector('.q .m').textContent),{timeout:30000});
console.log('phone flow state:',await p.evaluate(()=>document.querySelector('.q .m').textContent));
await p.evaluate(()=>document.querySelector('#desk').scrollIntoView());await w(1200);await p.screenshot({path:'/tmp/hd2/mob-desk.png'});
// intake tab renders
await p.evaluate(()=>document.querySelector('#settings').scrollIntoView());await p.evaluate(()=>document.querySelector('[data-t="Intake"]').click());await w(1500);await p.evaluate(()=>document.querySelector('#inon').click());await w(2000);
console.log('intake url shown:',await p.evaluate(()=>!!document.querySelector('#inurl')));await p.screenshot({path:'/tmp/hd2/mob-intake.png'});
console.log('ERRORS',errs);await b.close();
