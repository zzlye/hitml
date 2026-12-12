import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// 直接验证发布时使用的文档数据，防止页面和导出内容分别维护后发生偏差。
const { pages, mediaModels, API_ORIGIN, navigation } = await import("../public/docs/content.js");
const { pageMarkdown, renderPage, renderNavigation, resolveRoute } = await import("../public/docs/document.js");

test("图片与视频文档页面完整且编号唯一", () => {
  assert.deepEqual(pages.map((page) => page.id), ["image2", "banana", "seedream", "mj-v8.2", "video", "sd-video", "happywan", "taco-2.0-replace", "minimax-h3", "image-1k", "image-az", "image-adobe", "image-official"]);
  assert.equal(new Set(pages.map((page) => page.id)).size, pages.length);
  assert.equal(API_ORIGIN, "https://api.zzlye.xyz");
});

test("公开模型包含最新香蕉型号且移除下架名称", () => {
  assert.equal(mediaModels.length, 38);
  for (const name of ["gpt-image-2.5-flare-满血", "sd2.0-720p", "nano-banana-pro", "nano-banana-2.1", "nano-banana-3", "seedream-5-pro", "wan-3.0", "wan3.0-nsfw", "taco-2.0-replace"]) {
    assert.ok(mediaModels.some((model) => model.name === name), name);
  }
  assert.ok(!mediaModels.some(model => model.name === 'sd5p'));
  assert.ok(!mediaModels.some(model => model.name.endsWith('-官渠')));
  assert.ok(!pages.map(pageMarkdown).join('\n').includes('-官渠'));
  assert.ok(!mediaModels.some(model => /sd-2\.0-720p/.test(model.name)));
  for (const name of ['gpt-image-2.5-flare-4k', 'gpt-image-2.5-sunburst-4k', 'AZ-gpt-image-2', '官-gpt-image-2.5-flare']) assert.ok(mediaModels.some(model => model.name === name));
  assert.ok(mediaModels.every((model) => pages.some(page => page.id === model.page)));
});

test("旧链接仍可使用，旧公共章节与未知路径回到默认模型", () => {
  assert.equal(resolveRoute("#/banana"), "banana");
  assert.equal(resolveRoute("#/image2"), "image2");
  assert.equal(resolveRoute("#/"), "image2");
  assert.equal(resolveRoute("#/missing"), "image2");
});

test("网页与Markdown共用正文，所有示例JSON均可解析", () => {
  for (const page of pages) {
    const markdown = pageMarkdown(page);
    const html = renderPage(page);
    assert.ok(markdown.startsWith("# " + page.title));
    assert.ok(html.includes("<h1>" + page.title + "</h1>"));
    assert.ok(!html.includes("undefined"));
    for (const block of page.blocks) {
      if (block.type === "code" && block.lang === "json") assert.doesNotThrow(() => JSON.parse(block.value), page.id);
      if (block.type === "code") assert.ok(markdown.includes(block.value.trim()), page.id);
    }
  }
});

test("香蕉走原生协议，异步状态和任务路径使用本服务器契约", () => {
  const banana = pageMarkdown(pages.find((page) => page.id === "banana"));
  assert.ok(banana.includes("/v1beta/models/nano-banana-2:generateContent"));
  assert.ok(banana.includes("inlineData"));
  const tasks = pageMarkdown(pages.find((page) => page.id === "image2"));
  for (const state of ["pending", "processing", "waiting", "succeeded", "failed", "cancelled"]) assert.ok(tasks.includes(state));
  assert.ok(tasks.includes("Prefer: respond-async"));
  assert.ok(tasks.includes("result_expired"));
  assert.ok(tasks.includes("/v1/tasks/"));
});

test("视频示例保留真实时长和分辨率字段", () => {
  const video = pageMarkdown(pages.find((page) => page.id === "video"));
  assert.ok(video.includes("/v1/videos"));
  assert.ok(video.includes("duration"));
  assert.ok(video.includes("resolution"));
  assert.ok(video.includes("images"));
  assert.ok(video.includes("first_frame_url"));
});

test("默认分组明确区分基础1K与Adobe兼容型号", () => {
  const page = pages.find(page => page.id === 'image2');
  const text = pageMarkdown(page);
  for (const value of ['gpt-image-2.5-flare-4k', 'gpt-image-2.5-sunburst-满血', '32768字节', '最多16张', 'moderation', '1024x1024', '3840px', '655360至8294400', 'background', 'mask']) assert.ok(text.includes(value), value);
  const rows = page.blocks.find(block => block.type === 'table' && block.headers[0] === '模型名称').rows;
  assert.equal(rows.length, 12);
  for (const row of rows) {
    const basic = !/-(4k|满血)$/.test(row[0]);
    assert.equal(row[1], basic ? '仅1K' : '1K、2K、4K');
    assert.equal(row[5], basic ? '基础1K' : 'Adobe');
    assert.equal(row[3].includes('transparent'), !basic && /2\.[56]/.test(row[0]));
    assert.equal(row[4], basic ? '不开放' : '支持');
  }
  assert.equal(rows.find(row => row[0] === 'gpt-image-2-4k')[3], '不提供，省略');
  const requests = page.blocks.filter(block => block.lang === 'bash' && block.value.includes('--data')).map(block => JSON.parse(block.value.match(/--data\s+'([\s\S]*?)'/)[1]));
  assert.ok(requests.some(body => body.model === 'gpt-image-2.6-flare-4k' && body.images?.every(image => typeof image.image_url === 'string')));
  assert.ok(requests.some(body => body.model === 'gpt-image-2.6-flare' && body.images?.every(image => typeof image === 'string')));
  assert.ok(requests.every(body => !body.background || /2\.[56].*-(4k|满血)$/.test(body.model)));
});

test('GPT Image的24个预设尺寸同时满足像素与比例限制', async()=>{
  const { IMAGE2_SIZE_ROWS }=await import('../public/docs/image2-details.js');
  assert.equal(IMAGE2_SIZE_ROWS.length,8);
  for(const [ratio,...sizes] of IMAGE2_SIZE_ROWS) {
    assert.equal(sizes.length,3);
    for(const size of sizes){
      const [width,height]=size.split('x').map(Number);
      assert.ok(width%16===0&&height%16===0,ratio+size);
      assert.ok(Math.max(width,height)<=3840);
      assert.ok(Math.max(width/height,height/width)<=3);
      assert.ok(width*height>=655360&&width*height<=8294400);
    }
  }
});

test('香蕉型号、14种比例和512专属档位不套用GPT像素限制',async()=>{
  const { BANANA_MODELS,BANANA_SIZE_ROWS }=await import('../public/docs/image-model-details.js');
  assert.equal(BANANA_SIZE_ROWS.length,14);
  assert.equal(new Set(BANANA_SIZE_ROWS.map(row=>row[0])).size,14);
  const models=new Map(BANANA_MODELS.map(row=>[row[0],row]));
  assert.ok(models.get('nano-banana-2')[1].includes('512'));
  assert.ok(!models.get('nano-banana-2.1')[1].includes('512'));
  assert.equal(models.get('nano-banana-pro')[2],'10种');
  assert.equal(models.get('nano-banana-3')[1],'1K、2K、4K、8K');
  assert.equal(models.get('nano-banana-3')[2],'14种');
  const bananaModelTable=pages.find(p=>p.id==='banana').blocks.find(block=>block.type==='table'&&block.headers.includes('型号能力'));
  assert.deepEqual(bananaModelTable.headers,['模型名称','输出档位','比例数量','参考图上限','型号能力']);
  assert.ok(!bananaModelTable.headers.includes('Google官方模型代码'));
  const {BANANA3_SIZE_ROWS}=await import('../public/docs/image-model-details.js');
  assert.equal(BANANA3_SIZE_ROWS.length,14);
  assert.deepEqual(BANANA3_SIZE_ROWS.find(row=>row[0]==='1:1'),['1:1','1024x1024','2048x2048','4096x4096','8192x8192']);
  assert.deepEqual(BANANA3_SIZE_ROWS.find(row=>row[0]==='8:1'),['8:1','2816x352','5632x704','11264x1408','22528x2816']);
  assert.deepEqual(BANANA3_SIZE_ROWS.find(row=>row[0]==='21:9'),['21:9','1493x640','3061x1312','6122x2624','12244x5248']);
  const square=BANANA_SIZE_ROWS.find(row=>row[0]==='1:1');
  assert.deepEqual(square.slice(1),['512x512','1024x1024','2048x2048','4096x4096']);
  assert.equal(BANANA_SIZE_ROWS.find(row=>row[0]==='8:1')[4],'12288x1536');
  const page=pages.find(p=>p.id==='banana');
  assert.ok(pageMarkdown(page).includes('最多14张'));
  // 验证新增型号的实际可复制请求，而不是只检查标题中有没有名称。
  const block=page.blocks.find(b=>b.lang==='bash'&&b.value.includes('/nano-banana-2.1:generateContent'));
  const body=JSON.parse(block.value.match(/--data\s+'([\s\S]*?)'/)[1]);
  assert.deepEqual(body.generationConfig.imageConfig,{aspectRatio:'16:9',imageSize:'2K'});
  // URL输入与编辑沿用原生请求，不引入Images或聊天协议的字段。
  const urlRequests=page.blocks.filter(block=>block.lang==='bash'&&block.value.includes('"fileData"'));
  assert.equal(urlRequests.length,2);
  for(const request of urlRequests){
    const data=JSON.parse(request.value.match(/--data\s+'([\s\S]*?)'/)[1]);
    assert.ok(!('model' in data)&&!('images' in data)&&!('prompt' in data)&&!('mask' in data));
    const parts=data.contents[0].parts;
    assert.equal(data.contents[0].role,'user');
    assert.ok(parts[0].text);
    const images=parts.filter(part=>part.fileData);
    assert.ok(images.length>0&&images.length<=14);
    for(const part of images){
      assert.ok(!part.inlineData);
      assert.equal(new URL(part.fileData.fileUri).protocol,'https:');
      assert.ok(['image/png','image/jpeg','image/webp'].includes(part.fileData.mimeType));
    }
    assert.ok(data.generationConfig.responseModalities.includes('IMAGE'));
  }
  assert.ok(urlRequests.some(request=>request.value.includes('/nano-banana-pro:generateContent')&&request.value.includes('编辑第一张图')));
  assert.ok(pageMarkdown(page).includes('contents[].parts[].fileData.fileUri'));
  const banana3=page.blocks.find(block=>block.lang==='bash'&&block.value.includes('/nano-banana-3:generateContent'));
  const body3=JSON.parse(banana3.value.match(/--data\s+'([\s\S]*?)'/)[1]);
  assert.equal(body3.generationConfig.imageConfig.background,'transparent');
  assert.equal(body3.generationConfig.imageConfig.imageSize,'2K');
  const bananaMarkdown=pageMarkdown(page);
  assert.ok(!/Google|谷歌|官方|ai\.google\.dev|gemini-nano-banana-3/i.test(bananaMarkdown));
  assert.ok(!/Google|谷歌|官方|ai\.google\.dev|gemini-nano-banana-3/i.test(renderPage(page)));
  assert.ok(pageMarkdown(page).includes('SVG_LAYERING'));
});

test('Seedream提供具体1K/2K尺寸且未混入4K、背景或遮罩控制',()=>{
  const page=pages.find(p=>p.id==='seedream');
  const table=page.blocks.find(b=>b.type==='table'&&b.headers[0]==='比例');
  assert.equal(table.rows.length,8);
  assert.equal(table.headers.length,3);
  for(const block of page.blocks.filter(b=>b.lang==='bash')){
    for(const [,text] of block.value.matchAll(/--data\s+'([\s\S]*?)'/g)){
      const body=JSON.parse(text);
      assert.equal(body.model,'seedream-5-pro');
      assert.ok(table.rows.some(row=>row.includes(body.size)));
      assert.ok(!('background' in body)&&!('mask' in body));
    }
  }
});

test("文档不包含旧域名、私有地址或凭据", () => {
  const text = pages.map(pageMarkdown).join("\n");
  assert.ok(!/bafang|zzlye\.xyz:60|https?:\/\/(?:\d{1,3}\.){3}\d{1,3}|ssh|password/i.test(text));
  assert.ok(!text.includes("每90秒"));
  // 西米露已成为公开品牌，继续禁止旧品牌和依赖内部页面的操作说明。
  assert.ok(!/文运工坊|sd5p|以.*页面.*为准/.test(text));
  for (const page of pages) assert.ok(pageMarkdown(page).includes("© 西米露"));
  assert.ok(!text.includes("会被忽略，默认按 medium"));
  const html = readFileSync(new URL("../public/docs/index.html", import.meta.url), "utf8");
  assert.ok(html.includes("docs-nav"));
});

test("导出表格正确转义竖线，代码围栏不会被示例截断", () => {
  const page = { title: "导出测试", lead: "", blocks: [
    { type: "table", headers: ["字段"], rows: [["a|b"]] },
    { type: "code", lang: "text", value: "```\n示例" }
  ] };
  const markdown = pageMarkdown(page);
  assert.ok(markdown.includes("a\\|b"));
  assert.ok(markdown.includes("````text"));
});

test("导出文档链接指向实际文档站，不指向在线生成服务", () => {
  const markdown = pageMarkdown(pages.find((page) => page.id === "banana"));
  assert.ok(markdown.includes("https://zzlye.site/docs/index.html#/image2"));
  assert.ok(!markdown.includes("https://zzlye.xyz/docs/"));
});

test("页面转义占位符和HTML，任务对象字段保持真实契约", () => {
  const page = { title: "<script>", lead: "<API_KEY>", blocks: [] };
  const html = renderPage(page);
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;API_KEY&gt;"));
  const taskPage = pages.find((entry) => entry.id === "image2");
  const submitted = taskPage.blocks.find((block) => block.type === "code" && block.lang === "json" && JSON.parse(block.value).status === "pending");
  assert.equal(JSON.parse(submitted.value).object, "image_generation");
});
test('五类模型文档各自包含异步闭环与可执行示例', () => {
  for (const id of ['image2','banana','seedream','video','sd-video']) {
    const page=pages.find(p=>p.id===id), text=pageMarkdown(page);
    for(const term of ['Authorization','task_id','poll_url','Retry-After','result_expired','succeeded','failed','下载','完整示例']) assert.ok(text.includes(term),id+':'+term);
    const code=page.blocks.find(b=>b.lang==='javascript').value;
    assert.ok(code.includes('await pipeline'));
    assert.ok(code.includes('process.argv[2]'));
    assert.ok(code.includes('redirect: \'error\''));
    assert.ok(code.includes('.part'));
  }
});

test('Wan参数、整数进度与两种异步状态不能混用', () => {
  const page=pages.find(p=>p.id==='video'),text=pageMarkdown(page);
  for(const value of ['images','videos','audios','30秒','720p','wan3.0-nsfw','completed','succeeded','/v1/videos/','/v1/tasks/']) assert.ok(text.includes(value),value);
  for(const b of page.blocks.filter(b=>b.lang==='json')) {
    const obj=JSON.parse(b.value);
    if(obj.progress!==undefined) assert.ok(Number.isInteger(obj.progress)&&obj.progress>=0&&obj.progress<=100);
    if(obj.object==='video') assert.ok(['queued','in_progress','completed','failed'].includes(obj.status));
  }
  const source=page.blocks.find(b=>b.lang==='javascript').value;
  assert.ok(!source.includes('Prefer:'));
  assert.ok(source.includes("id.startsWith('async_')"));
});

test('所有cURL请求体是合法JSON且使用本站端点', () => {
  let count=0;
  for(const page of pages) for(const block of page.blocks.filter(b=>b.type==='code'&&b.lang==='bash')) {
    for(const [,body] of block.value.matchAll(/--data\s+'([\s\S]*?)'/g)) { assert.doesNotThrow(()=>JSON.parse(body),page.id);count++; }
    if(block.value.includes('curl ')) assert.ok(/https:\/\/api\.(?:zzlye\.xyz|xn--v5z30ywuk\.com)\//.test(block.value),page.id);
  }
  assert.ok(count>=7);
});

test('所有模型页不显示本页目录，正文仍支持深链接', () => {
  for(const page of pages) {
    const html=renderPage(page);
    assert.ok(!html.includes('page-toc'));
    assert.ok(!html.includes('本页目录'));
    for(const [index,block] of page.blocks.entries()) if(block.type==='heading') {
      assert.ok(html.includes('id="section-'+index+'"'));
      assert.equal(resolveRoute('#/'+page.id+'?section='+index),page.id);
    }
  }
});

test('网页代码和可独立运行的示例文件逐字一致', () => {
  for(const [id,file,lang] of [['image2','image2.mjs','javascript'],['banana','banana.mjs','javascript'],['seedream','seedream.mjs','javascript'],['image2','images.mjs','javascript'],['video','video.mjs','javascript'],['video','video.py','python'],['sd-video','sd-video.mjs','javascript'],['sd-video','sd-video.py','python']]) {
    const block=pages.find(p=>p.id===id).blocks.find(b=>b.lang===lang);
    // 忽略不同系统的换行编码，其余正文必须一致。
    assert.equal(block.value.replaceAll('\r\n','\n'),readFileSync(new URL('../public/docs/examples/'+file,import.meta.url),'utf8').replaceAll('\r\n','\n'));
  }
  const banana=pages.find(p=>p.id==='banana').blocks.filter(b=>b.lang==='json').map(b=>JSON.parse(b.value));
  assert.equal(banana.find(b=>b.status==='pending').object,'gemini_image_generation');
});


test('目录按生图和视频分为两个文件夹且所有文档只归类一次',()=>{
  const folders = navigation.filter(item => item.pages);
  assert.equal(navigation.length, 2);
  assert.equal(folders.length, 2);
  assert.deepEqual(folders.map(item=>item.label), ['生图', '视频']);
  assert.deepEqual(folders[0].pages, ['image-1k', 'banana', 'image-az', 'image-adobe', 'image-official', 'image2', 'seedream', 'mj-v8.2']);
  assert.deepEqual(folders[1].pages, ['video', 'happywan', 'taco-2.0-replace', 'sd-video', 'minimax-h3']);
  assert.deepEqual(folders.flatMap(item=>item.pages).sort(), pages.map(page=>page.id).sort());
  const html = renderNavigation(navigation);
  assert.equal((html.match(/<details\b/g) || []).length, 2);
  assert.equal((html.match(/data-route=/g) || []).length, pages.length);
  for (const page of pages) assert.ok(html.includes('data-route="' + page.id + '"'));
  for(const old of ['start','models','tasks','errors']) assert.equal(resolveRoute('#/'+old),'image2');
  const all=pages.map(pageMarkdown).join('\n\n');
  // 代码围栏内的中文注释不是Markdown页面标题。
  let inCode=false;
  const headings=all.split('\n').filter(line=>{
    if(line.startsWith('```')) inCode=!inCode;
    return !inCode&&line.startsWith('# ');
  });
  assert.equal(headings.length,pages.length);
  for(const page of pages)for(const block of page.blocks.filter(b=>b.type==='links')){
    assert.ok(block.items.every(item=>pages.some(p=>p.id===item.id)));
  }
  assert.ok(!/#\/(?:start|models|tasks|errors)(?:\s|\))/u.test(all));
});

test('Wan页同时包含Videos与网关可恢复示例',()=>{
  const page=pages.find(p=>p.id==='video');
  const examples=page.blocks.filter(b=>b.lang==='javascript');
  assert.equal(examples.length,2);
  assert.ok(examples[0].value.includes("'/v1/videos/'"));
  assert.ok(examples[1].value.includes("Prefer: 'respond-async'"));
  assert.ok(examples[1].value.includes("WENYUN_VIDEO_MODEL || 'wan-3.0'"));
  assert.equal(examples[1].value.replaceAll('\r\n','\n'),readFileSync(new URL('../public/docs/examples/video-gateway.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n'));
  assert.ok(!pageMarkdown(page).includes('“任务与下载”章节'));
});

test('Wan页面只保留两款固定720p型号，规格与示例一致',()=>{
  const page=pages.find(p=>p.id==='video'), markdown=pageMarkdown(page);
  const table=page.blocks.find(b=>b.type==='table'&&b.headers[0]==='模型名称');
  const models=['wan-3.0','wan3.0-nsfw'];
  assert.equal(table.rows.length,2);
  assert.deepEqual(table.rows.map(row=>row[0]),models.map(model=>'`'+model+'`'));
  assert.deepEqual(mediaModels.filter(model=>model.page==='video').map(model=>model.name),models);
  assert.ok(!/TACO|taco-2\.0-replace/.test(markdown));
  for(const row of table.rows){
    assert.deepEqual(row.slice(3),['最多10张','最多5条','最多5条']);
    assert.equal(row[1],'视频生成');
    assert.ok(row[2].includes('固定`720p`'));
  }
  const submissions=page.blocks.filter(b=>b.type==='code').flatMap(b=>
    b.lang==='json' ? [JSON.parse(b.value)] : [...b.value.matchAll(/--data\s+'([\s\S]*?)'/g)].map(([,body])=>JSON.parse(body))
  ).filter(body=>body.prompt);
  assert.ok(submissions.length>0);
  for(const body of submissions){
    assert.ok(models.includes(body.model));
    assert.ok(Number.isInteger(body.duration)&&body.duration>=2&&body.duration<=30);
    if(body.resolution)assert.equal(body.resolution,'720p');
    for(const [key,max] of [['images',10],['videos',5],['audios',5]]){
      assert.ok((body[key]||[]).length<=max);
      for(const url of body[key]||[])assert.ok(url.startsWith('https://'));
    }
    for(const key of ['seconds','input_reference','image_urls','video_urls','audio_urls'])assert.ok(!(key in body));
    if(body.last_frame_url)assert.ok(body.first_frame_url);
  }
  assert.ok(submissions.some(b=>b.model==='wan-3.0'&&b.duration===30&&b.images?.length===2));
  assert.ok(submissions.some(b=>b.first_frame_url&&b.last_frame_url));
  assert.ok(submissions.some(b=>b.model==='wan3.0-nsfw'&&!b.resolution));
  assert.ok(markdown.includes('参考视频不计费'));
  assert.ok(markdown.includes('2–30秒'));
  assert.ok(!/480p|标准版|快速版|Prime|8个型号|三档|特殊玩法/.test(markdown));
  assert.ok(!/wan-3\.0-prime|wan3\.0-video|wan-3\.0-(?:标准|快速|\d+p)/.test(markdown));
});

test('TACO独立页面可直接访问、切换和导出，保留素材规格与两套任务流程',()=>{
  const page=pages.find(p=>p.id==='taco-2.0-replace');
  assert.ok(page);
  assert.equal(resolveRoute('#/taco-2.0-replace'),'taco-2.0-replace');
  assert.equal(mediaModels.find(m=>m.name==='taco-2.0-replace').page,page.id);
  assert.ok(navigation.find(folder=>folder.id==='video-models').pages.includes(page.id));
  assert.ok(renderNavigation(navigation).includes('href="#/taco-2.0-replace"'));
  const markdown=pageMarkdown(page);
  assert.ok(renderPage(page).includes('<h1>TACO 2.0 Replace 视频</h1>'));
  assert.ok(markdown.startsWith('# TACO 2.0 Replace 视频'));
  assert.ok(!/wan-3\.0|wan3\.0-nsfw|Wan 3/.test(markdown));
  const specs=page.blocks.find(b=>b.type==='table'&&b.headers[0]==='项目');
  for(const row of [['模型名称','`taco-2.0-replace`'],['输出分辨率','1080p'],['生成时长','5–60秒'],['参考图片','最多10张'],['源/参考视频','最多10条'],['参考音频','最多10条']]){
    assert.deepEqual(specs.rows.find(r=>r[0]===row[0]),row);
  }
  for(const endpoint of ['POST https://api.xn--v5z30ywuk.com/v1/videos`','GET https://api.xn--v5z30ywuk.com/v1/videos/{task_id}`','GET https://api.xn--v5z30ywuk.com/v1/videos/{task_id}/content`'])assert.ok(markdown.includes(endpoint));
  assert.ok(!markdown.includes('api.xn--v5z30ywuk.com/v1/video/generations'));
  const submit=page.blocks.find(b=>b.lang==='bash'&&b.value.includes('--data'));
  assert.ok(submit.value.includes('Prefer: respond-async'));
  const body=JSON.parse(submit.value.match(/--data\s+'([\s\S]*?)'/)[1]);
  assert.equal(body.model,'taco-2.0-replace');
  assert.ok(Number.isInteger(body.duration)&&body.duration>=5&&body.duration<=60);
  assert.equal(body.resolution,'1080p');
  assert.ok(body.video_urls?.length&&body.image_urls?.length&&body.audio_urls?.length);
  for(const key of ['image_urls','video_urls','audio_urls']){
    assert.ok(body[key].length<=10);
    assert.ok(body[key].every(url=>url.startsWith('https://')));
  }
  for(const key of ['images','videos','audios','seconds','input_reference'])assert.ok(!(key in body));
  const responses=page.blocks.filter(b=>b.lang==='json').map(b=>JSON.parse(b.value));
  assert.ok(responses.some(b=>b.id==='async_example'&&b.status==='pending'&&b.poll_url==='/v1/tasks/async_example'));
  assert.ok(responses.some(b=>b.id==='async_example'&&b.status==='succeeded'&&b.result_expired===false&&b.media[0].kind==='video'));
  assert.ok(responses.some(b=>b.id==='task_example'&&b.status==='completed'&&b.progress==='100'&&b.url.endsWith('/content')));
  for(const term of ['subject_replace requires a source video','Retry-After','result_expired','error.message'])assert.ok(markdown.includes(term));
});

test('SD四款型号的分辨率与素材上限在全部请求中保持一致',()=>{
  const page=pages.find(p=>p.id==='sd-video'),text=pageMarkdown(page);
  // 按图片、视频、音频分别校验，720p型号必须拒绝视频参考。
  const limits={
    'sd2.0-720p':['720p',9,0,3],
    'sd2.5-480p':['480p',30,10,10],
    'sd2.5-720p':['720p',30,0,10],
    'sd2.5-1080p':['1080p',30,10,10]
  };
  assert.equal(resolveRoute('#/sd-video'),'sd-video');
  for(const name of Object.keys(limits))assert.ok(mediaModels.some(m=>m.name===name&&m.page==='sd-video'));
  for(const term of ['image_urls','video_urls','audio_urls','first_frame','last_frame','@Image1','@Video1','@Audio1','completed','succeeded','result_expired','HTTPS'])assert.ok(text.includes(term),term);
  assert.ok(!/rolldek|sd-2\.[05]|sd2\.0(?!-720p)|sd2\.5-720p-pro|固定720p|4–15秒|4–30秒/.test(text));
  const modelTable=page.blocks.find(block=>block.type==='table'&&block.headers[0]==='模型名称');
  assert.equal(modelTable.rows.length,4);
  for(const [model,[resolution,images,videos,audios]] of Object.entries(limits)){
    assert.deepEqual(modelTable.rows.find(row=>row[0]==='`'+model+'`'),
      ['`'+model+'`','`'+resolution+'`','最多'+images+'张','最多'+audios+'条',videos?'最多'+videos+'条':'不支持']);
  }
  // 表格、提示和参数说明都要区分两个720p型号，不能只修表格而遗留旧上限。
  assert.ok(page.blocks.some(block=>block.type==='note'&&block.value.includes('sd2.0-720p最多9张图片、3条音频')&&block.value.includes('sd2.5-720p最多30张图片、10条音频')));
  const parameters=page.blocks.find(block=>block.type==='table'&&block.headers.includes('规则'));
  assert.ok(parameters.rows.find(row=>row[0]==='`image_urls`')[3].includes('sd2.5-480p、sd2.5-720p与sd2.5-1080p均最多30张'));
  assert.ok(parameters.rows.find(row=>row[0]==='`audio_urls`')[3].includes('sd2.5-480p、sd2.5-720p与sd2.5-1080p均最多10条'));
  assert.ok(!/两个720p型号均最多9张|sd2\.0-720p与sd2\.5-720p均最多9张/.test(text));
  // 检查实际可复制的请求，不只检查文字是否出现关键字。
  const requests=[];
  for(const block of page.blocks.filter(b=>b.type==='code')){
    assert.ok(!/^\+\s+-/m.test(block.value),'示例不能残留补丁标记');
    if(block.lang==='json')requests.push(JSON.parse(block.value));
    if(block.lang==='bash')for(const [,body] of block.value.matchAll(/--data\s+'([\s\S]*?)'/g))requests.push(JSON.parse(body));
  }
  for(const body of requests.filter(b=>b.prompt)){
    assert.ok(Object.hasOwn(limits,body.model),body.model);
    const [resolution,images,videos,audios]=limits[body.model];
    assert.ok(Number.isInteger(body.duration)&&body.duration>0);
    assert.equal(body.resolution,resolution);
    assert.ok(!('image_refs' in body)&&!('input_reference' in body)&&!('seconds' in body));
    for(const [field,max] of [['image_urls',images],['video_urls',videos],['audio_urls',audios]]){
      assert.ok((body[field]||[]).length<=max);
      for(const url of body[field]||[])assert.ok(url.startsWith('https://'));
    }
    if(body.first_frame||body.last_frame){
      assert.ok(body.model.startsWith('sd2.5-'));
      assert.ok(body.first_frame&&body.last_frame);
      for(const key of ['image_urls','video_urls','audio_urls'])assert.ok(!(key in body));
    }
  }
  assert.ok(requests.filter(b=>b.prompt).length>=6);
  assert.deepEqual(new Set(requests.filter(b=>b.prompt).map(body=>body.model)),new Set(Object.keys(limits)));
  const gateway=page.blocks.filter(b=>b.lang==='javascript')[1];
  assert.equal(gateway.value.replaceAll('\r\n','\n'),readFileSync(new URL('../public/docs/examples/sd-video-gateway.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n'));
});
