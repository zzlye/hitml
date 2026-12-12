import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { pages } from '../public/docs/content.js';

// 执行页面里的原始示例，只替换请求和计时器，不访问任何真实生成接口。
const bootstrap = String.raw`import { createRequire, syncBuiltinESMExports } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const calls = [];
const delays = [];
require('node:timers/promises').setTimeout = async (ms) => { delays.push(ms); };
syncBuiltinESMExports();
const scenario = process.env.DOCS_SCENARIO;
let polls = 0;
process.on('exit', () => writeFileSync('calls.json', JSON.stringify({ calls, delays })));
const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers });
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(input);
  calls.push({ url: url.href, method: options.method || 'GET', headers: options.headers, body: options.body });
  if (url.origin !== 'https://api.zzlye.xyz') throw new Error('测试禁止访问外部地址');
  if (options.headers?.Authorization !== 'Bearer test-key') throw new Error('缺少鉴权');
  if (options.method === 'POST') {
    if (scenario === 'create-error') return json({error:{message:'提交失败'}},503);
    return json({ task_id:'async_test', poll_url:'/v1/tasks/async_test' }, 202, {'Retry-After':'7'});
  }
  if (url.pathname === '/v1/tasks/async_test') {
    polls++;
    if (scenario === 'retry') {
      if (polls === 1) return json({},429,{'Retry-After':'8'});
      if (polls === 2) return json({},503);
      if (polls === 3) throw new Error('模拟查询网络错误');
      if (polls === 4) return json({status:'waiting'});
    }
    if (scenario === 'failed' || scenario === 'cancelled') return json({status:scenario,error:{message:'任务停止'}});
    if (scenario === 'unknown') return json({status:'unrecognized'});
    if (scenario === 'unauthorized') return json({error:{message:'鉴权失败'}},401);
    return json({status:'succeeded',result_expired:scenario==='expired',result:{data:[]},media:[{url:scenario==='foreign'? 'https://other.example/result.png':'/v1/tasks/async_test/media/0',content_type:'image/png'}]});
  }
  if (url.pathname === '/v1/tasks/async_test/media/0') return new Response('mock-media', {headers:{'Content-Type':'image/png'}});
  throw new Error('测试遇到未预期的地址');
};
`;

function execute(pageId, scenario, resume = false, exampleIndex = 0, model = '', resolution = '') {
  const base = process.platform === 'win32' ? 'D:/tmp' : tmpdir();
  mkdirSync(base, {recursive:true});
  const dir = mkdtempSync(join(base, 'hitml-doc-example-'));
  try {
    const source = pages.find((p) => p.id === pageId).blocks.filter((b) => b.type === 'code' && b.lang === 'javascript')[exampleIndex].value;
    writeFileSync(join(dir, 'generate.mjs'), source);
    writeFileSync(join(dir, 'mock.mjs'), bootstrap);
    writeFileSync(join(dir, 'reference.png'), 'reference-bytes');
    if (resume) writeFileSync(join(dir, 'saved.json'), JSON.stringify({task_id:'async_test',poll_url:'/v1/tasks/async_test'}));
    const child = spawnSync(process.execPath, ['--import', pathToFileURL(join(dir,'mock.mjs')).href, join(dir,'generate.mjs'), ...(resume ? ['saved.json'] : [])], {
      cwd: dir, encoding: 'utf8', timeout: 8000,
      env: { ...process.env, WENYUN_API_KEY: 'test-key', DOCS_SCENARIO: scenario, WENYUN_IMAGE_MODEL: model, WENYUN_VIDEO_MODEL: ['video','happywan'].includes(pageId)?model:'', WENYUN_VIDEO_RESOLUTION: resolution, WENYUN_SD_MODEL:pageId==='sd-video'?model:'' }
    });
    assert.ok(!child.error, child.error?.message);
    assert.ok(existsSync(join(dir,'calls.json')), child.stderr);
    const report = JSON.parse(readFileSync(join(dir,'calls.json'),'utf8'));
    const file = existsSync(join(dir,'result-0.png')) ? readFileSync(join(dir,'result-0.png'),'utf8') : null;
    return { ...report, status: child.status, output: child.stdout + child.stderr, file };
  } finally {
    // 临时示例运行结束后清理，不把示例结果加入仓库。
    rmSync(dir, {recursive:true,force:true});
  }
}

test('异步示例只提交一次并流式保存结果文件', () => {
  const result = execute('image2','success');
  assert.equal(result.status,0,result.output);
  assert.equal(result.file,'mock-media');
  assert.equal(result.calls.filter(c=>c.method==='POST').length,1);
  assert.equal(result.delays[0],7000);
});

test('查询限流和网络故障不会造成重复生成', () => {
  const result = execute('image2','retry');
  assert.equal(result.status,0,result.output);
  assert.equal(result.calls.filter(c=>c.method==='POST').length,1);
  assert.equal(result.calls.filter(c=>c.url.endsWith('/async_test')).length,5);
  assert.ok(result.delays[1] >= 8000);
});

test('恢复任务只查询下载，不发送新的创建请求', () => {
  const result = execute('image2','success',true);
  assert.equal(result.status,0,result.output);
  assert.equal(result.calls.filter(c=>c.method==='POST').length,0);
  assert.equal(result.file,'mock-media');
});

for (const scenario of ['failed','cancelled','expired','unknown','unauthorized','create-error','foreign']) {
  test('示例正确停止并保留错误：'+scenario, () => {
    const result=execute('image2',scenario);
    assert.equal(result.status,1,result.output);
    assert.equal(result.file,null);
    assert.equal(result.calls.filter(c=>c.method==='POST').length,1);
    assert.ok(result.calls.every(c=>new URL(c.url).origin==='https://api.zzlye.xyz'));
  });
}

test('香蕉示例使用原生端点和正确的参考图编码', () => {
  const result=execute('banana','success');
  assert.equal(result.status,0,result.output);
  assert.equal(result.calls.filter(call => call.method === 'POST').length,1);
  assert.equal(result.file,'mock-media');
  const request=result.calls[0];
  assert.ok(request.url.endsWith('/v1beta/models/nano-banana-2:generateContent'));
  const body=JSON.parse(request.body);
  const data=body.contents[0].parts[1].inlineData;
  assert.equal(data.mimeType,'image/png');
  assert.equal(Buffer.from(data.data,'base64').toString(),'reference-bytes');
});

for (const model of ['nano-banana-2','nano-banana-2.1','nano-banana-pro','nano-banana-3']) {
  test('香蕉完整示例按型号选择端点：'+model,()=>{
    const result=execute('banana','success',false,0,model);
    assert.equal(result.status,0,result.output);
    const posts=result.calls.filter(call=>call.method==='POST');
    assert.equal(posts.length,1);
    assert.ok(posts[0].url.endsWith('/v1beta/models/'+model+':generateContent'));
    const body=JSON.parse(posts[0].body);
    assert.deepEqual(body.generationConfig.imageConfig,{aspectRatio:'1:1',imageSize:'1K'});
    assert.deepEqual(body.generationConfig.responseModalities,['IMAGE']);
    assert.equal(result.file,'mock-media');
  });
}
test('香蕉错误型号在发送请求前停止',()=>{
  const result=execute('banana','success',false,0,'missing-model');
  assert.equal(result.status,1);
  assert.equal(result.calls.length,0);
});

test('Seedream三个型号可提交、退避查询和下载，恢复不重复生成',()=>{
  for(const model of ['seedream-5.5','seedream-5.5-nsfw','seedream-5-pro']) {
    const result=execute('seedream','retry',false,0,model);
    assert.equal(result.status,0,result.output);
    assert.equal(result.file,'mock-media');
    const posts=result.calls.filter(call=>call.method==='POST');
    assert.equal(posts.length,1);
    const body=JSON.parse(posts[0].body);
    assert.equal(body.model,model);
    assert.equal(body.size,'2048x2048');
    assert.equal(body.n,1);
  }
  const resumed=execute('seedream','success',true);
  assert.equal(resumed.status,0,resumed.output);
  assert.equal(resumed.calls.filter(call=>call.method==='POST').length,0);
  const invalid=execute('seedream','success',false,0,'seedream-4.0');
  assert.equal(invalid.status,1);
  assert.equal(invalid.calls.length,0);
});

for (const [pageId, model] of [['image2','gpt-image-2.6-flare'],['image-1k','gpt-image-2.6-flare'],['image-adobe','gpt-image-2.6-flare'],['image-az','AZ-gpt-image-2.6-flare'],['image-official','官-gpt-image-2.6-flare'],['seedream','seedream-5.5']]) {
  test(pageId + '示例按页面模型完成生成与保存', () => {
    const result=execute(pageId,'success');
    assert.equal(result.status,0,result.output);
    assert.equal(result.file,'mock-media');
    const posts=result.calls.filter(call=>call.method==='POST');
    assert.equal(posts.length,1);
    assert.equal(JSON.parse(posts[0].body).model,model);
  });
}


test('Wan网关示例使用视频创建入口且仅提交一次',()=>{
  const result=execute('video','success',false,1);
  assert.equal(result.status,0,result.output);
  const posts=result.calls.filter(call=>call.method==='POST');
  assert.equal(posts.length,1);
  assert.ok(posts[0].url.endsWith('/v1/videos'));
  assert.equal(JSON.parse(posts[0].body).model,'wan-3.0');
  assert.equal(JSON.parse(posts[0].body).duration,10);
  assert.equal(result.file,'mock-media');
  const resumed=execute('video','success',true,1);
  assert.equal(resumed.status,0,resumed.output);
  assert.equal(resumed.calls.filter(call=>call.method==='POST').length,0);
});

test('HappyWan两种档位完成提交、查询、下载和恢复，错误档位在提交前终止',()=>{
  for (const model of ['happywan-720p','happywan-1080p']) {
    const result=execute('happywan','retry',false,0,model);
    assert.equal(result.status,0,result.output);
    assert.equal(result.file,'mock-media');
    const posts=result.calls.filter(call=>call.method==='POST');
    assert.equal(posts.length,1);
    const body=JSON.parse(posts[0].body);
    assert.equal(body.model,model);
    assert.equal(body.duration,4);
    assert.equal(body.resolution,model.split('-').at(-1));
  }
  const resumed=execute('happywan','success',true);
  assert.equal(resumed.status,0,resumed.output);
  assert.equal(resumed.calls.filter(call=>call.method==='POST').length,0);
  for(const [model,resolution] of [['happywan-720p','1080p'],['happywan-1080p','720p'],['happywan-480p','480p']]) {
    const result=execute('happywan','success',false,0,model,resolution);
    assert.equal(result.status,1,result.output);
    assert.equal(result.calls.length,0);
  }
});

// 网关示例同样覆盖所有公开型号，不能只改页面表格。
for(const model of ['wan-3.0','wan3.0-nsfw'])for(const resolution of ['','720p'])test('Wan网关 '+model+' '+resolution+'完成归档下载',()=>{
  const r=execute('video','success',false,1,model,resolution);
  assert.equal(r.status,0,r.output);assert.equal(r.file,'mock-media');
  const posts=r.calls.filter(c=>c.method==='POST');assert.equal(posts.length,1);
  assert.equal(JSON.parse(posts[0].body).model,model);assert.equal(JSON.parse(posts[0].body).resolution,'720p');
});
test('Wan网关示例拒绝其他分辨率与全部下架型号且不提交',()=>{
  const invalid=[
    ...['wan-3.0','wan3.0-nsfw'].flatMap(model=>['480p','1080p'].map(resolution=>[model,resolution])),
    ...['标准','快速'].flatMap(version=>['','-480p','-720p','-1080p'].map(suffix=>['wan-3.0'+suffix+'-'+version,'720p']))
  ];
  for(const [model,resolution] of invalid){
    const r=execute('video','success',false,1,model,resolution);assert.equal(r.status,1,r.output);assert.equal(r.calls.length,0);
  }
});

test('SD网关示例按本页模型创建并支持恢复与过期停止',()=>{
  for(const scenario of ['success','retry','expired','failed','foreign']){
    const result=execute('sd-video',scenario,false,1);
    assert.equal(result.status,['success','retry'].includes(scenario)?0:1,result.output);
    const posts=result.calls.filter(c=>c.method==='POST');
    assert.equal(posts.length,1);
    assert.ok(posts[0].url.endsWith('/v1/videos'));
    const body=JSON.parse(posts[0].body);
    assert.equal(body.model,'sd2.5-720p');assert.equal(body.duration,6);
    assert.equal(body.resolution,'720p');
    assert.ok(result.calls.every(c=>new URL(c.url).origin==='https://api.zzlye.xyz'));
  }
  const resumed=execute('sd-video','success',true,1);
  assert.equal(resumed.status,0,resumed.output);
  assert.equal(resumed.calls.filter(c=>c.method==='POST').length,0);
});

// 网关模式也按同一模型分辨率提交，任务返回与查询格式保持原样。
for(const [model,resolution] of [['sd2.0-720p','720p'],['sd2.5-480p','480p'],['sd2.5-720p','720p'],['sd2.5-1080p','1080p']]) test('SD网关型号分辨率：'+model,()=>{
  const r=execute('sd-video','success',false,1,model);
  assert.equal(r.status,0,r.output);
  const posts=r.calls.filter(c=>c.method==='POST');assert.equal(posts.length,1);
  const body=JSON.parse(posts[0].body);assert.equal(body.model,model);assert.equal(body.resolution,resolution);
});
