import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pages, navigation, mediaModels } from '../public/docs/content.js';
import { pageMarkdown, renderPage, renderNavigation, resolveRoute } from '../public/docs/document.js';

const page = pages.find(item => item.id === 'happywan');
const markdown = pageMarkdown(page);

test('HappyWan可独立切换和导出，两个固定档位归入视频目录', () => {
  assert.equal(resolveRoute('#/happywan'), 'happywan');
  assert.ok(navigation.find(item => item.id === 'video-models').pages.includes(page.id));
  assert.ok(renderNavigation(navigation).includes('href="#/happywan"'));
  assert.ok(renderPage(page).includes('<h1>HappyWan 视频</h1>'));
  assert.ok(markdown.startsWith('# HappyWan 视频'));
  assert.deepEqual(mediaModels.filter(model => model.page === 'happywan').map(model => model.name), ['happywan-720p', 'happywan-1080p']);
  assert.ok(!/官方|来自|参考上游|qianwenai|aliyun|dashscope|happywan-prime|happywan-480p/i.test(markdown));
  assert.ok(!pageMarkdown(pages.find(item => item.id === 'video')).includes('happywan-'));
});

test('HappyWan将本站4秒下限与素材单段2秒下限区分，按类型给出50/10/10上限', () => {
  const table = page.blocks.find(block => block.type === 'table' && block.headers[0] === '模型名称');
  assert.deepEqual(table.rows, [
    ['`happywan-720p`', '固定720p', '4–45秒，整数', '最多50张', '最多10段', '最多10段'],
    ['`happywan-1080p`', '固定1080p', '4–45秒，整数', '最多50张', '最多10段', '最多10段']
  ]);
  for (const term of ['25000字符', '70份', '240–8000', '240–4096', '24–60fps', '200MB', '30MB', '15MB', '2–45秒', '≤输出时长', '以实际文件为准', '60fps', '@图1', '@视频1', '@音频1']) assert.ok(markdown.includes(term), term);
  assert.ok(!markdown.includes('输出帧率为24fps'));
  assert.ok(!markdown.includes('参考视频不计费'));
});

test('HappyWan不会把受理成功等同扩展参数生效，明确音频、封装和尾帧的实际边界', () => {
  for (const term of ['generate_audio', 'output_format', 'return_last_frame', 'reference_task_type', 'watermark', 'false仍返回含声音AAC音轨', '填写mov后仍返回MP4', '未返回尾帧图片', 'audio:false', '尚未完成本站验证']) assert.ok(markdown.includes(term), term);
  const submissions=page.blocks.filter(block=>block.lang==='bash'&&block.value.includes('--data')).flatMap(block=>[...block.value.matchAll(/--data\s+'([\s\S]*?)'/g)].map(([,body])=>JSON.parse(body)));
  for(const body of submissions) for(const field of ['audio','generate_audio','output_format','return_last_frame','watermark','reference_task_type','extra_parameters','metadata']) assert.ok(!(field in body),field);
});

test('HappyWan完整列出两个档位的六种画幅，不能把横屏尺寸套到竖屏和方图', () => {
  const table = page.blocks.find(block => block.type === 'table' && block.headers[0] === 'aspect_ratio');
  assert.deepEqual(table.rows, [
    ['16:9', '1280x720', '1920x1080'], ['4:3', '1112x834', '1664x1248'],
    ['1:1', '960x960', '1440x1440'], ['3:4', '834x1112', '1248x1664'],
    ['9:16', '720x1280', '1080x1920'], ['21:9', '1470x630', '2206x946']
  ]);
  assert.ok(markdown.includes('adaptive'));
});

test('HappyWan可复制请求使用本站地址、正确档位和URL素材，异步示例覆盖完整闭环', () => {
  const requests = [];
  for (const block of page.blocks.filter(item => item.lang === 'bash' && item.value.includes('--data'))) {
    assert.ok(block.value.includes("'https://api.zzlye.xyz/v1/videos'"));
    assert.ok(block.value.includes('Prefer: respond-async'));
    for (const [, body] of block.value.matchAll(/--data\s+'([\s\S]*?)'/g)) requests.push(JSON.parse(body));
  }
  assert.ok(requests.length >= 2);
  for (const body of requests) {
    assert.equal(body.resolution, body.model.split('-').at(-1));
    assert.ok(Number.isInteger(body.duration) && body.duration >= 4 && body.duration <= 45);
    assert.ok(!('seconds' in body));
    for (const [key, max] of [['image_urls', 50], ['video_urls', 10], ['audio_urls', 10]]) {
      assert.ok((body[key] || []).length <= max);
      assert.ok((body[key] || []).every(url => url.startsWith('https://')));
    }
  }
  const responses = page.blocks.filter(block => block.lang === 'json').map(block => JSON.parse(block.value));
  assert.ok(responses.some(body => body.status === 'pending' && body.poll_url.endsWith('/v1/tasks/async_example')));
  assert.ok(responses.some(body => body.status === 'succeeded' && !body.result_expired && body.media.some(item => item.kind === 'video')));
  for (const term of ['Retry-After', 'waiting', 'processing', 'failed', 'cancelled', 'completed', '/content', 'error.message']) assert.ok(markdown.includes(term), term);
  const source = page.blocks.find(block => block.lang === 'javascript').value;
  assert.equal(source.replaceAll('\r\n', '\n'), readFileSync(new URL('../public/docs/examples/happywan.mjs', import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
});
