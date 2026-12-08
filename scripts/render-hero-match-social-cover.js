import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {HERO_MATCH_SOCIAL} from './hero-match-social.js';
// Optional authoring tool: pass an installed Playwright module path. Not part of production builds.
const require=createRequire(import.meta.url);
const {chromium}=require(process.argv[2]??'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const template=await readFile(new URL('./social/hero-match-cover.html',import.meta.url),'utf8');
 const logo='data:image/svg+xml;base64,'+(await readFile('public/assets/branding/how-header-logo-complete.svg')).toString('base64');
 const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
 for(const [language,copy] of Object.entries(HERO_MATCH_SOCIAL)){
  await page.setContent(template);
  await page.evaluate(({language,copy,logo})=>{document.documentElement.lang=language;document.body.className=language;document.querySelector('h1').textContent=copy.headline;document.querySelector('p').textContent=copy.intro;document.querySelector('img').src=logo;},{language,copy,logo});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()));});
  await page.screenshot({path:`public/assets/hero-match/social/cover-${language}.png`});
 }
}finally{await browser.close();}
