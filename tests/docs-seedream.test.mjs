import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pages, navigation, mediaModels } from '../public/docs/content.js';
import { pageMarkdown, renderPage, resolveRoute } from '../public/docs/document.js';

const page = pages.find(page => page.id === 'seedream');
const text = pageMarkdown(page);

test('Seedream保留原路由并在生图目录列出5.5与5 Pro，页面和导出使用同一正文', () => {
  assert.equal(resolveRoute('#/seedream'), 'seedream');
  assert.ok(navigation.find(folder => folder.id === 'image-models').pages.includes('seedream'));
  assert.equal(page.title, 'Seedream 5.5 / 5 Pro');
  assert.ok(renderPage(page).includes('<h1>Seedream 5.5 / 5 Pro</h1>'));
  assert.ok(text.startsWith('# Seedream 5.5 / 5 Pro'));
  assert.deepEqual(mediaModels.filter(model => model.page === 'seedream').map(model => model.name), ['seedream-5-pro', 'seedream-5.5', 'seedream-5.5-nsfw']);
  assert.ok(!/官方|火山|字节|volcengine|bytedance|volces|doubao-seedream|特殊玩法/.test(text));
});

test('Seedream区分5.5的1.5K与5 Pro的1K，八种画幅使用各自尺寸', () => {
  const models = page.blocks.find(b => b.type === 'table' && b.headers[0] === '模型名称');
  assert.deepEqual(models.rows, [
    ['seedream-5.5', 'Images文生图与参考图编辑', '1.5K、2K', '最多10张'],
    ['seedream-5.5-nsfw', 'Images文生图与参考图编辑', '1.5K、2K', '最多10张'],
    ['seedream-5-pro', 'Images文生图与参考图编辑', '1K、2K', '最多10张']
  ]);
  const sizes = page.blocks.filter(b => b.type === 'table' && b.headers[0] === '比例');
  assert.equal(sizes.length, 2);
  assert.deepEqual(sizes[0].headers, ['比例', '1.5K：size', '2K：size']);
  assert.equal(sizes[0].rows.length, 8);
  assert.deepEqual(sizes[0].rows.find(row => row[0] === '16:9'), ['16:9', '2048x1152', '2816x1584']);
  assert.deepEqual(sizes[0].rows.find(row => row[0] === '9:16'), ['9:16', '1152x2048', '1584x2816']);
  assert.deepEqual(sizes[0].rows.find(row => row[0] === '21:9'), ['21:9', '2352x1008', '3136x1344']);
  for (const [ratio, ...values] of sizes[0].rows) for (const value of values) {
    const [width,height] = value.split('x').map(Number);
    const [rw,rh] = ratio.split(':').map(Number);
    assert.equal(width/height, rw/rh, value);
    assert.ok(width*height>=921600 && width*height<=4624220, value);
  }
  assert.deepEqual(sizes[1].headers, ['比例', '1K：size', '2K：size']);
  assert.ok(sizes[1].rows.some(row => row.includes('1024x1024')));
});

test('Seedream同时给出URL与本地文件编辑，参考素材和单张输出规则保持一致', () => {
  const sizes = page.blocks.find(b => b.type === 'table' && b.headers[1] === '1.5K：size');
  const submissions=[];
  for (const block of page.blocks.filter(b => b.lang === 'bash' && b.value.includes('--data'))) {
    assert.ok(block.value.includes('Prefer: respond-async'));
    assert.ok(block.value.includes('https://api.zzlye.xyz/v1/images/'));
    for (const [,json] of block.value.matchAll(/--data\s+'([\s\S]*?)'/g)) {
      const body = JSON.parse(json);
      submissions.push(body);
      assert.equal(body.model, 'seedream-5.5');
      assert.equal(body.n, 1);
      assert.ok(sizes.rows.some(row => row.includes(body.size)));
      for (const field of ['background','mask','layer_decomposition','stream','sequential_image_generation']) assert.ok(!(field in body));
    }
  }
  assert.ok(submissions.some(body => !body.image));
  const edited=submissions.find(body => Array.isArray(body.image));
  assert.ok(edited.image.length<=10);
  assert.ok(edited.image.every(url => url.startsWith('https://')));
  const multipart=page.blocks.find(b=>b.lang==='bash'&&b.value.includes("-F 'model=seedream-5.5'"));
  assert.ok(multipart.value.includes("image[]=@product.png"));
  assert.ok(multipart.value.includes("image[]=@style.png"));
  assert.ok(!multipart.value.includes('Content-Type: application/json'));
  for (const term of ['30MB','36000000','1/16','data:image/png;base64,','最多10张','n固定填写1']) assert.ok(text.includes(term),term);
});

test('Seedream5.5完整解释扩展参数与冲突组合，不将模型能力当作本站已验证效果', () => {
  for(const term of ['background','transparent','opaque','output_format','layer_decomposition','2–100','默认30','text_recognition','z_index','bounding_box','optimize_prompt_options.mode','standard','watermark','不提供流式输出','尚未逐项完成效果验证','不能与jpeg组合','拆层时不传background']) assert.ok(text.includes(term),term);
  assert.ok(!text.includes('生成内容来自'));
  assert.ok(!text.includes('seedream-5-pro支持1K、2K和最多10张参考图。'));
});

test('Seedream异步闭环、导出示例与下载脚本同步使用5.5默认型号', () => {
  for(const term of ['task_id','poll_url','succeeded','failed','result_expired','Retry-After','/v1/tasks/','media[].url','seedream.mjs']) assert.ok(text.includes(term),term);
  const code=page.blocks.find(block=>block.lang==='javascript').value;
  assert.equal(code.replaceAll('\r\n','\n'),readFileSync(new URL('../public/docs/examples/seedream.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n'));
  assert.ok(code.includes("WENYUN_IMAGE_MODEL || 'seedream-5.5'"));
  const pending=page.blocks.filter(block=>block.lang==='json').map(block=>JSON.parse(block.value)).find(value=>value.status==='pending');
  assert.equal(pending.model,'seedream-5.5');
  assert.ok(!text.includes('generate.mjs'));
});
