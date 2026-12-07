from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess, time, json, os
ROOT=Path(__file__).resolve().parents[1]
GAMES=sorted(p.stem for p in (ROOT/'games').glob('*.js'))
server=subprocess.Popen(['node','tests/serve.mjs','4187'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(.3)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
  errors=[]
  def watch(page):
   page.on('pageerror',lambda e:errors.append(str(e)))
  def launch(page,base,g):
   if base=='standalone': page.evaluate('(id)=>{location.hash="play/"+id;}',g)
   else: page.goto(base+'#play/'+g,wait_until='domcontentloaded')
   page.get_by_role('button',name='Start',exact=True).click(timeout=5000)
   page.locator('.game-surface').wait_for(state='visible',timeout=5000)
   page.locator('.game-overlay').wait_for(state='hidden',timeout=5000)
   assert page.locator('.game-surface').locator('canvas,.puzzle').count()>0,g
  filectx=browser.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce',offline=True,accept_downloads=True)
  page=filectx.new_page();watch(page)
  requests=[];page.on('request',lambda req: requests.append(req.url) if req.url.startswith(('https:','http:')) else None)
  page.set_content((ROOT/'Rajagala_Play_Offline.html').read_text(),wait_until='domcontentloaded');page.locator('.hero').wait_for(timeout=5000)
  offline='standalone'
  for g in GAMES: launch(page,offline,g)
  assert not requests, requests
  print('PASS 18/18 desktop single-file games with network disabled + no network requests',flush=True)
  page.evaluate('location.hash="play/brahmi-memory"');page.locator('[data-boost]').select_option('time');page.get_by_role('button',name='Start',exact=True).click();page.locator('.game-overlay').wait_for(state='hidden');assert page.locator('[data-stat=time]').inner_text() in ['93s','92s'];page.get_by_role('button',name='Pause',exact=True).click();page.get_by_role('button',name='Resume',exact=True).click();page.locator('.game-overlay').wait_for(state='hidden')
  page.evaluate('location.hash="settings"');page.locator('#export-data').wait_for();
  with page.expect_download() as dl: page.locator('#export-data').click()
  data=json.loads(Path(dl.value.path()).read_text());assert data['version']==4
  page.once('dialog',lambda d:d.accept());page.locator('#import-file').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':json.dumps(data).encode()});page.get_by_text('Backup imported successfully.',exact=True).wait_for(timeout=3000)
  page.evaluate('location.hash="games"');page.locator('#sort-games').select_option('az');titles=page.locator('#results .card h3').all_text_contents();assert len(titles)==18 and titles==sorted(titles,key=str.lower)
  print('PASS boost timer, pause/resume, backup export/import, game sorting',flush=True)
  mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce',offline=True)
  m=mobile.new_page();watch(m)
  m.set_content((ROOT/'Rajagala_Play_Offline.html').read_text(),wait_until='domcontentloaded')
  m.evaluate('location.hash="games"');m.locator('#results .card').first.wait_for(timeout=5000);assert m.locator('#results .card').count()==18
  for g in GAMES:
   launch(m,'standalone',g)
   assert m.evaluate('document.documentElement.scrollWidth <= innerWidth'),g
  print('PASS 18/18 mobile viewport offline single-file games, no horizontal overflow',flush=True)
  assert not errors,errors
  print('PASS no uncaught browser JavaScript errors',flush=True)
  browser.close()
finally:
 server.terminate();server.wait(timeout=5)
