import { IMAGE2_SIZE_ROWS } from './image2-details.js?v=20261027-groups';
import { SEEDREAM_EXAMPLE } from './seedream-example.js?v=20261212-seedream55';

const heading = value => ({ type: 'heading', value });
const paragraph = value => ({ type: 'paragraph', value });
const note = value => ({ type: 'note', value });
const table = (headers, rows) => ({ type: 'table', headers, rows });
const code = (lang, value) => ({ type: 'code', lang, value });
const request = (path, body) => code('bash', `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1/images/${path}' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  -H 'Prefer: respond-async' \\
  --data '${JSON.stringify(body, null, 2)}'`);

export const SEEDREAM_55_MODELS = ['seedream-5.5', 'seedream-5.5-nsfw'];
export const SEEDREAM_55_SIZE_ROWS = [
  ['1:1', '1536x1536', '2048x2048'],
  ['4:3', '1792x1344', '2368x1776'],
  ['3:4', '1344x1792', '1776x2368'],
  ['16:9', '2048x1152', '2816x1584'],
  ['9:16', '1152x2048', '1584x2816'],
  ['3:2', '1872x1248', '2496x1664'],
  ['2:3', '1248x1872', '1664x2496'],
  ['21:9', '2352x1008', '3136x1344']
];

const modelBlocks = [
  table(['模型名称', '接口', '尺寸档位', '参考图上限'], [
    ['seedream-5.5', 'Images文生图与参考图编辑', '1.5K、2K', '最多10张'],
    ['seedream-5.5-nsfw', 'Images文生图与参考图编辑', '1.5K、2K', '最多10张'],
    ['seedream-5-pro', 'Images文生图与参考图编辑', '1K、2K', '最多10张']
  ]),
  paragraph('文生图使用POST /v1/images/generations，参考图编辑使用POST /v1/images/edits。API Base URL为https://api.zzlye.xyz/v1，使用Authorization: Bearer <API_KEY>鉴权；Key需有对应模型的分组权限。'),
  note('5.5使用本页1.5K、2K尺寸，不套用5 Pro的1K档位。seedream-5.5-nsfw沿用5.5的请求方式与尺寸；后缀不代表新增参数、更多参考图或不同的任务协议。普通生成每次输出1张图片，n固定填写1。')
];

const parameters = [
  table(['字段', '类型', '要求 / 默认建议', '说明'], [
    ['model', 'string', '必填', '填写上表中的完整名称，示例默认seedream-5.5'],
    ['prompt', 'string', '必填', '描述内容、构图、文字、画风；编辑时按顺序说明每张参考图的作用。建议中文不超过300字、英文不超过600词，这是写作建议，不是接口硬上限'],
    ['size', 'string', '建议2048x2048', '使用对应型号表中的具体宽x高，英文小写x；比例不单独填写为size，不使用GPT Image的quality控制分辨率'],
    ['image', 'string / string[]', 'JSON参考图编辑必填', '单图填写图片URL，多图填写URL数组；最多10张，也可使用data:image/png;base64,...形式的Data URL'],
    ['image / image[]', '文件', 'multipart参考图编辑必填', '单图用image，多图重复image[]；与JSON参考图写法二选一，不在JSON里填写本机文件路径'],
    ['n', 'integer', '固定1', '普通生成单张图片；不通过增大n启用组图，也不把n当作输入参考图数量'],
    ['response_format', 'string', '建议b64_json', 'url返回data[].url，b64_json返回data[].b64_json；与output_format文件格式是不同概念'],
    ['quality / mask', '扩展字段', '基础请求不传', '不使用GPT Image的xhigh/max、input_fidelity或遮罩约定；局部修改直接写入prompt']
  ]),
  heading('Seedream 5.5比例与具体尺寸'),
  table(['比例', '1.5K：size', '2K：size'], SEEDREAM_55_SIZE_ROWS),
  paragraph('以上尺寸适用于seedream-5.5与seedream-5.5-nsfw。例如横屏16:9使用2048x1152或2816x1584，竖屏9:16使用1152x2048或1584x2816。输出以返回图片的实际宽高为准；本页不将4K或自定义超大尺寸列为本站可用档位。'),
  heading('Seedream 5 Pro比例与具体尺寸'),
  table(['比例', '1K：size', '2K：size'], IMAGE2_SIZE_ROWS.map(([ratio, small, medium]) => [ratio, small, medium])),
  heading('参考图格式与传输'),
  table(['项目', '要求'], [
    ['数量', '普通编辑最多10张，保持输入顺序；第1张、第2张等指代对应输入图片'],
    ['格式', 'JPEG、PNG、WebP、BMP、TIFF、GIF、HEIC、HEIF；文件上传优先PNG/JPEG/WebP'],
    ['单图大小', '不超过30MB；URL排队与生成期间保持可访问'],
    ['宽高', '宽和高均大于14px；总像素不超过36000000，宽/高在1/16至16之间'],
    ['URL', '使用可直接读取图片的HTTP(S)地址，不使用需要登录的分享页、本机路径或blob地址'],
    ['Base64', '填写带MIME前缀的Data URL，例如data:image/png;base64,...；普通裸Base64不是图片URL，大图优先用URL或文件上传']
  ]),
  paragraph('图片编辑通过提示词说明保留与修改的对象，例如“保留第一张图的商品轮廓，使用第二张图的色调，只修改背景”。继续编辑时将上一次结果作为新参考图提交；任务编号只用于查询，不能替代参考图。'),
  heading('5.5透明背景、图层拆分与OCR参数'),
  paragraph('以下为5.5扩展字段的含义与组合要求，本站渠道尚未逐项完成效果验证。普通生成和参考图编辑先使用前面的基础字段；透明通道、拆层与OCR应单独核验结果后再集成，不将请求受理视为功能已生效。'),
  table(['字段', '类型 / 取值', '组合要求'], [
    ['background', 'string：auto / transparent / opaque', 'auto自动选择，transparent请求RGBA，opaque请求RGB；transparent需配合output_format=png，不能与jpeg组合。拆层时不传background'],
    ['output_format', 'string：png / jpeg', '控制文件格式；5.5的参数默认值为png。response_format只控制URL/Base64返回方式，不能用它代替文件格式'],
    ['layer_decomposition', 'boolean，默认false', 'true请求拆分图层，仅输入1张PNG或JPEG；输入图至少262144像素、不超过36000000像素且≤30MB'],
    ['layer_decomposition_options.max_images', 'integer：2–100，默认30', '仅拆层时使用，包含底图与图层的总张数；最多1张底图加99层，不表示普通生成可以n=100'],
    ['layer_decomposition_options.text_recognition', 'boolean，默认false', '仅拆层时请求规整文字的内容、字体、颜色与样式；非文字层、艺术字与手写体不保证返回OCR'],
    ['optimize_prompt_options.mode', 'string：standard', '5.5仅使用standard，不套用5 Pro的fast选项'],
    ['watermark', 'boolean', '请求是否添加可见水印；参数传递与实际输出效果需单独验证'],
    ['stream / sequential_image_generation', '不启用', '5.5普通生成不提供流式输出或关联组图；使用Prefer: respond-async查询后台任务并不等于SSE流式响应']
  ]),
  paragraph('拆层结果需要保留每个图片项以及z_index、bounding_box、name、description；启用文字识别后读取data[].text_recognition。不能只保存data[0]，否则会丢失其他图层。扩展请求不复用普通生成的n字段表示图层数；本站未验证的字段不放入下面可直接复制的基础示例。')
];

const generationBlocks = [request('generations', {
  model: 'seedream-5.5', prompt: '一幅花店门口的清晨插画，柔和日光，横向16:9构图', size: '2816x1584', response_format: 'b64_json', n: 1
}), paragraph('使用seedream-5.5-nsfw时只替换model，size与任务流程不变。5 Pro继续使用自己的1K、2K尺寸表，不使用5.5的1.5K档位。')];

const referenceBlocks = [
  paragraph('URL参考图：使用JSON向/v1/images/edits提交image字符串或数组。下面两张图片按数组顺序对应第一张商品图、第二张风格图。'),
  request('edits', { model: 'seedream-5.5', prompt: '保留第一张图的商品，参考第二张图的色调和构图，只调整背景', image: ['https://cdn.example.com/product.png', 'https://cdn.example.com/style.jpg'], size: '2048x2048', response_format: 'b64_json', n: 1 }),
  paragraph('本地文件：使用multipart/form-data，多个image[]各对应一个文件；由cURL生成Content-Type和boundary，不手工添加application/json请求头。'),
  code('bash', `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1/images/edits' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Prefer: respond-async' \\
  -F 'model=seedream-5.5' \\
  -F 'prompt=保留第一张图的商品，参考第二张图的色调和构图' \\
  -F 'image[]=@product.png' \\
  -F 'image[]=@style.png' \\
  -F 'size=2048x2048' \\
  -F 'response_format=b64_json' \\
  -F 'n=1'`)
];

// 替换模型专属章节，继续共用已有的异步闭环和错误处理说明。
export function createSeedreamPage(page, replaceSections) {
  const updated = replaceSections(page, {
    '模型选择': blocks => [blocks[0], ...modelBlocks],
    '文生图': blocks => [blocks[0], ...generationBlocks],
    '参考图编辑': blocks => [blocks[0], ...referenceBlocks],
    '常用字段': blocks => [blocks[0], ...parameters]
  });
  return {
    ...updated,
    label: 'Seedream 5.5 / 5 Pro',
    title: 'Seedream 5.5 / 5 Pro',
    lead: '三款型号的文生图、URL与文件参考图编辑、1K/1.5K/2K尺寸、5.5扩展字段、异步查询与下载。',
    blocks: updated.blocks.map(block => {
      if (block.lang === 'javascript') return { ...block, value: SEEDREAM_EXAMPLE };
      if (block.lang === 'json') {
        const body = JSON.parse(block.value);
        if (body.model === 'seedream-5-pro') return { ...block, value: JSON.stringify({ ...body, model: 'seedream-5.5' }, null, 2) };
      }
      if (typeof block.value === 'string' && block.value.includes('generate.mjs')) {
        return { ...block, value: block.value.replaceAll('generate.mjs', 'seedream.mjs') };
      }
      return block;
    })
  };
}
