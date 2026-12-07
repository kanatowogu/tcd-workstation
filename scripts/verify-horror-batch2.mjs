import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdtemp, writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
const sleep = ms => new Promise(r => setTimeout(r,ms));
const root = path.resolve('dist');
const temp = await mkdtemp(path.join(tmpdir(),'tcd-batch2-'));
console.log('Output folder:', temp);
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.woff2':'font/woff2', '.ogg':'audio/ogg', '.mp3':'audio/mpeg' };
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    if(url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const file = path.join(root,url.pathname.replace(/^\/tcd-workstation\/?/, '').replace(/^\/+/, '') || 'index.html');
    if (!file.startsWith(root + path.sep)) throw Error('resource outside distribution');
    const bytes = await readFile(file);
    res.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
    res.end(bytes);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0,'127.0.0.1',r));
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--remote-debugging-port=0','--no-first-run','--enable-unsafe-swiftshader',...(process.argv.includes('--software') ? ['--use-angle=swiftshader'] : ['--use-angle=d3d11']),
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--window-size=1400,950',
  '--user-data-dir='+temp,'about:blank'
],{windowsHide:true,stdio:'ignore'});
let ws;
try {
  let port;
  for(let i=0;i<80&&!port;i++) {
    await sleep(100);
    try { port=Number((await readFile(path.join(temp,'DevToolsActivePort'),'utf8')).split('\n')[0]); } catch {}
  }
  assert(port,'Chrome debugging port');
  const targets=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json());
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
  let id=0;
  const pending=new Map(), errors=[], logs=[], misses=[];
  ws.onmessage=event=>{
    const {id,method,params,result,error}=JSON.parse(event.data);
    if(id && pending.has(id)) {
      const [res,rej]=pending.get(id);pending.delete(id);if(error) rej(Error(error.message));else res(result);
    } else if(method==='Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description||params.exceptionDetails.text);
    else if(method==='Runtime.consoleAPICalled' && params.type==='error') logs.push(params.args.map(a=>a.value??a.description).join(' '));
    else if(method==='Network.responseReceived' && params.response.status >= 400) misses.push(params.response.url);
  };
  const send=(method,params={})=>new Promise((res,rej)=>{
    pending.set(++id,[res,rej]);ws.send(JSON.stringify({id,method,params}));
  });
  const evaluate=async expression=>{
    const { result,exceptionDetails }=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(exceptionDetails) throw Error(exceptionDetails.exception?.description??exceptionDetails.text);
    return result.value;
  };
  const wait=async (expression,label=expression,ms=9000)=>{
    const end=Date.now()+ms;
    do { if (await evaluate('Boolean('+expression+')')) return; await sleep(70); } while(Date.now()<end);
    throw Error('Timed out: '+label);
  };
  const button=label=>`Array.from(document.querySelectorAll('.dev-menu-root button')).find(b=>b.textContent.trim()===${JSON.stringify(label)})`;
  const click=async label=>{
    await wait(button(label),label);
    await evaluate(`${button(label)}.click()`);
    await sleep(90);
  };
  const mouse=(type,x,y,button='none',buttons=0,deltaY=0)=>send('Input.dispatchMouseEvent',{
     type,x,y,button,buttons,...(type==='mouseWheel'?{deltaX:0,deltaY}:{clickCount:1})
  });
  const screenshot=async name=>{
    const file=path.join(temp,name+'.png');
    const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await writeFile(file,Buffer.from(data,'base64'));
    console.log('Screenshot',file);
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', {width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/tcd-workstation/'});
  await wait("document.querySelector('.dev-menu-toggle')");
  const dev = async label => {
    await evaluate("if (!document.querySelector('#dev-menu-panel')) document.querySelector('.dev-menu-toggle').click()");
    await click(label);
  };
  const closeDev = () => evaluate("document.querySelector('.dev-menu-close')?.click()");
  const dragWindow = async (id, x, y) => {
    const [startX, startY, dx, dy] = await evaluate(`(() => {
      const win = document.querySelector('[data-win-id="${id}"]');
      const title = win.querySelector('.tcd-win-titlebar').getBoundingClientRect();
      const workspace = document.querySelector('.tcd-os-workspace').getBoundingClientRect();
      return [title.x + 76, title.y + title.height / 2,
        (${x} - win.offsetLeft) * workspace.width / 1024,
        (${y} - win.offsetTop) * workspace.height / 604];
    })()`);
    await mouse('mouseMoved', startX, startY);
    await mouse('mousePressed', startX, startY, 'left', 1);
    for (let step = 1; step <= 8; step++) {
      await mouse('mouseMoved', startX + dx * step / 8, startY + dy * step / 8, 'none', 1);
    }
    await mouse('mouseReleased', startX + dx, startY + dy, 'left');
    await evaluate("document.querySelector('.os-horror-helper header button')?.click()");
  };
  const gpu = await evaluate(`(() => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const extension = gl?.getExtension('WEBGL_debug_renderer_info');
    return extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : 'unknown';
  })()`);
  const fps = async label => {
    const measured = await evaluate(`new Promise(resolve => {
      const start = performance.now();
      let frames = 0;
      function tick(now) {
        frames++;
        if (now - start >= 2200) resolve(Math.round(10000 * frames / (now - start)) / 10);
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    })`);
    console.log(label, measured, 'FPS', gpu);
    return measured;
  };

  await dev('S2 (Cab 2)');
  await closeDev();
  await wait("document.querySelector('.theme-act2-bleed .crt-surface.etched')");
  assert.equal(await evaluate("document.querySelectorAll('.crt-surface.etched path').length"), 5);
  assert.equal(await evaluate("document.querySelectorAll('.os-act2-scratches').length"), 0);
  await sleep(850);
  await screenshot('b2_s2_crt_glass');
  const rates = [await fps('S2')];

  await dev('S3-A (Rot)');
  await closeDev();
  await wait("document.querySelector('.theme-clinical')");
  await sleep(850);
  rates.push(await fps('S3-A'));
  await dev('Trigger Knock');
  await dev('Trigger Eye');
  await wait("document.querySelector('.perceptual-apparition[data-visible]')");
  await sleep(1000);
  await screenshot('b2_s3a_rot_os');
  const eye = await evaluate(`(() => {
    const r = document.querySelector('.perceptual-apparition').getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  })()`);
  await mouse('mouseMoved', ...eye);
  await wait("!document.querySelector('.perceptual-apparition[data-visible]')");

  await dev('S3-B (Bloom)');
  await closeDev();
  await wait("document.querySelector('.theme-act3-fairytale .crt-surface.dew')");
  await sleep(880);
  await screenshot('b2_s3b_bloom_os');
  rates.push(await fps('S3-B'));

  await dev('Open Recycle');
  await wait("document.querySelector('.os-recycle')");
  await sleep(1450);
  await dragWindow('recycle', 20, 30);
  await evaluate("document.querySelector('.os-recycle-toolbar button').click()");
  await wait("document.querySelector('.os-recycle').textContent.includes('Recycle Bin is empty.')");
  await wait("document.querySelector('.os-recycle').textContent.includes('nora_clara_2582.bak')");
  await dev('Open Calc');
  await wait("document.querySelector('.os-calc')");
  await dragWindow('calc', 585, 50);
  for (const label of ['2', '+', '3', '=']) {
    await evaluate(`[...document.querySelectorAll('.os-calc button')].find(b => b.textContent.trim() === ${JSON.stringify(label)}).click()`);
  }
  assert.match(await evaluate("document.querySelector('.os-calc-digits').textContent"), /2847|8014|30247|YOU ARE STILL HERE|STAY/);
  await wait("document.querySelector('.os-calc-digits').textContent === '5'");
  await dev('Open Paint');
  await wait("document.querySelector('.os-paint-canvas')");
  await dragWindow('paint', 115, 204);
  const paint = await evaluate(`(() => {
    const r = document.querySelector('.os-paint-canvas').getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  })()`);
  await mouse('mouseMoved', ...paint);
  await mouse('mousePressed', ...paint, 'left', 1);
  await mouse('mouseMoved', paint[0]+25, paint[1]+6, 'none', 1);
  await mouse('mouseReleased', paint[0]+25, paint[1]+6, 'left');
  await wait(`(() => {
    const canvas = document.querySelector('.os-paint-canvas');
    return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some((value,index) => index%4===3 && value>0 && value<255);
  })()`);
  await dev('Trigger OS Hijack');
  await wait("document.querySelector('.os-horror-helper')");
  await sleep(450);
  await screenshot('b2_os_hijack_apps');
  await evaluate("document.querySelector('.os-horror-helper footer button:last-child').dispatchEvent(new PointerEvent('pointerover',{bubbles:true}))");
  await wait("document.querySelector('.helper-dodged')");
  await evaluate("document.querySelector('.helper-dodged').click()");
  await wait("!document.querySelector('.os-horror-helper')");
  await evaluate("document.querySelector('.tcd-tray-btn').click()");
  await wait("document.querySelector('.os-recycle').textContent.includes('双眼已移除.tmp')");
  await evaluate("document.querySelector('.tcd-tray-btn').click()");
  await wait("document.querySelector('.os-recycle').textContent.includes('eyes_removed.tmp')");
  rates.push(await fps('CRT zoom'));
  console.log({ pageErrors: errors, consoleErrors: logs, missingAssets: misses, output: temp });
  assert.deepEqual(errors, []);
  assert.deepEqual(logs, []);
  assert.deepEqual(misses, []);
  assert(Math.min(...rates) >= 55, `55 FPS target missed: ${rates.join(', ')}`);
} finally { ws?.close(); browser.kill(); server.close(); }