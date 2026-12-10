import { IMAGE2_SIZE_ROWS } from './image2-details.js?v=20261016-image-url-edit';

// 各模型独立列出可用参数，不向客户展示内部参考工具或渠道地址。
const heading = (value) => ({ type: 'heading', value });
const paragraph = (value) => ({ type: 'paragraph', value });
const note = (value) => ({ type: 'note', value });
const table = (headers, rows) => ({ type: 'table', headers, rows });
const json = (value) => ({ type: 'code', lang: 'json', value: JSON.stringify(value, null, 2) });

export const BANANA_MODELS = [
  ['nano-banana-2', '512、1K、2K、4K', '14种', '支持512档位'],
  ['nano-banana-2.1', '1K、2K、4K', '14种', '不支持512档位'],
  ['nano-banana-pro', '1K、2K、4K', '10种', '不支持1:4、4:1、1:8、8:1'],
  ['nano-banana-3', '1K、2K、4K、8K', '14种', '支持透明背景、分层与物体分割']
];

// 这里逐项采用Google官方列出的Nano Banana 3输出尺寸。
export const BANANA3_SIZE_ROWS = [
  ['1:1', '1024x1024', '2048x2048', '4096x4096', '8192x8192'],
  ['1:4', '512x2048', '1024x4096', '2048x8192', '4096x16384'],
  ['1:8', '352x2816', '704x5632', '1408x11264', '2816x22528'],
  ['2:3', '832x1248', '1664x2496', '3328x4992', '6656x9984'],
  ['3:2', '1248x832', '2496x1664', '4992x3328', '9984x6656'],
  ['3:4', '864x1152', '1752x2336', '3504x4672', '7008x9344'],
  ['4:1', '2048x512', '4096x1024', '8192x2048', '16384x4096'],
  ['4:3', '1152x864', '2336x1752', '4672x3504', '9344x7008'],
  ['4:5', '895x1120', '1817x2272', '3634x4544', '7268x9088'],
  ['5:4', '1120x895', '2272x1817', '4544x3634', '9088x7268'],
  ['8:1', '2816x352', '5632x704', '11264x1408', '22528x2816'],
  ['9:16', '756x1344', '1530x2720', '3060x5440', '6120x10880'],
  ['16:9', '1344x756', '2720x1530', '5440x3060', '10880x6120'],
  ['21:9', '1493x640', '3061x1312', '6122x2624', '12244x5248']
];
export const BANANA_MODEL_BLOCKS = [
  table(['平台模型名', 'Google官方模型代码', '输出档位', '比例数量', '参考图上限', '型号能力'], [
    ['`nano-banana-2`', '`gemini-3.1-flash-image`', '512、1K、2K、4K', '14种', '最多14张', '高效率图片生成与编辑'],
    ['`nano-banana-2.1`', '`gemini-nano-banana-2.1`', '1K、2K、4K', '14种', '最多14张', '高效率生成与对话式编辑'],
    ['`nano-banana-pro`', '`gemini-3-pro-image`', '1K、2K、4K', '10种', '最多14张', '复杂指令与高保真文字'],
    ['`nano-banana-3`', '`gemini-nano-banana-3`', '1K、2K、4K、8K', '14种', '最多14张', '原生透明、分层、物体分割与8K']
  ]),
  table(['模型', '文生图 / 图生图接口'], BANANA_MODELS.map(([model]) => [model, `POST /v1beta/models/${model}:generateContent`])),
  note('四款型号使用Gemini原生generateContent协议，model写在URL路径中，使用平台模型名，不在JSON顶层添加model。Google官方模型代码与本站模型别名对应关系见上表。文生图和图生图只相差parts中是否包含参考图。')
];

// 香蕉像素映射不经过GPT Image的像素预算或3:1比例规整。
export const BANANA_SIZE_ROWS = [
  ['1:1', '512x512', '1024x1024', '2048x2048', '4096x4096'],
  ['3:2', '632x424', '1264x848', '2528x1696', '5056x3392'],
  ['2:3', '424x632', '848x1264', '1696x2528', '3392x5056'],
  ['16:9', '688x384', '1376x768', '2752x1536', '5504x3072'],
  ['9:16', '384x688', '768x1376', '1536x2752', '3072x5504'],
  ['4:3', '600x448', '1200x896', '2400x1792', '4800x3584'],
  ['3:4', '448x600', '896x1200', '1792x2400', '3584x4800'],
  ['4:5', '464x576', '928x1152', '1856x2304', '3712x4608'],
  ['5:4', '576x464', '1152x928', '2304x1856', '4608x3712'],
  ['21:9', '792x168', '1584x672', '3168x1344', '6336x2688'],
  ['1:4', '256x1024', '512x2048', '1024x4096', '2048x8192'],
  ['4:1', '1024x256', '2048x512', '4096x1024', '8192x2048'],
  ['1:8', '192x1536', '384x3072', '768x6144', '1536x12288'],
  ['8:1', '1536x192', '3072x384', '6144x768', '12288x1536']
];
export const BANANA_PARAMETER_BLOCKS = [
  table(['字段', '类型', '要求 / 默认建议', '说明'], [
    ['contents', 'array', '必填', '单次生成传一条user消息，不用Images的prompt字段替代'],
    ['contents[].role', 'string', '建议user', '当前用户的生成要求'],
    ['contents[].parts', 'array', '必填', '至少一个text提示词；参考图使用inlineData或fileData，每张图单独一个part'],
    ['contents[].parts[].text', 'string', '必填', '多图时按排列顺序说明参考图用途'],
    ['contents[].parts[].inlineData.mimeType', 'string', 'Base64传图时必填', 'image/png、image/jpeg、image/webp，与文件内容一致'],
    ['contents[].parts[].inlineData.data', 'string', 'Base64传图时必填', '纯Base64，不带data:image/png;base64,前缀，不填写URL或本机路径'],
    ['contents[].parts[].fileData.mimeType', 'string', 'URL传图时填写', 'image/png、image/jpeg、image/webp，与链接返回的图片内容一致'],
    ['contents[].parts[].fileData.fileUri', 'string', 'URL传图时必填', '可访问的图片HTTPS直链；无需放入inlineData.data或在客户端转为Base64'],
    ['generationConfig.responseModalities', 'string[]', '建议["IMAGE"]', '如需同时读取文字可用["TEXT","IMAGE"]'],
    ['generationConfig.imageConfig.aspectRatio', 'string', '建议1:1', '枚举值见下表，不使用1376x768等像素字符串'],
    ['generationConfig.imageConfig.imageSize', 'string', '建议1K', 'Nano Banana 3支持1K、2K、4K、8K；Nano Banana 2支持字符串"512"；其他型号使用各自表中的档位。均区分大小写'],
    ['generationConfig.imageConfig.background', 'string', '仅nano-banana-3', 'auto、opaque、transparent；透明输出使用PNG，详见Nano Banana 3专项说明'],
    ['generationConfig.imageConfig.task', 'string', '仅nano-banana-3', 'UPSCALE用于放大参考图片；SVG_LAYERING用于分层SVG与PNG预览']
  ]),
  paragraph('请求仍使用Gemini原生字段，不添加Images协议的quality、output_format、n或size。Nano Banana 3的background与task放在generationConfig.imageConfig内，不使用Interactions API的response_format字段。需要多张独立结果时创建多个请求并分别保存任务编号。'),
  heading('Nano Banana 2 / 2.1 / Pro比例与尺寸（不含Nano Banana 3）'),
  paragraph('请求只发送aspectRatio与imageSize，下表宽高用于说明输出尺寸，不作为size字段发送。前10种比例四款型号均支持；后4种超宽/超长比例不适用于nano-banana-pro。512列仅用于nano-banana-2。Nano Banana 3官方像素映射见下表。'),
  table(['aspectRatio', '512：仅Banana 2', '1K', '2K', '4K'], BANANA_SIZE_ROWS),
  note('Pro的1K、2K、4K分别对应1024、2048、4096像素方图；2.1不支持512档位。21:9的512尺寸单独列出，不从1K等比推算；保存时读取实际图片宽高。'),
  heading('Nano Banana 3：比例与1K至8K输出尺寸'),
  paragraph('以下尺寸来自Google官方Nano Banana 3表格；输出尺寸会随aspectRatio和imageSize变化，不使用旧型号的像素映射。图片输出还会计入相应图像token。'),
  table(['aspectRatio', '1K', '2K', '4K', '8K'], BANANA3_SIZE_ROWS),
  note('nano-banana-3支持1:1、1:4、1:8、2:3、3:2、3:4、4:1、4:3、4:5、5:4、8:1、9:16、16:9、21:9。8K图像像素尺寸最高可达22528x2816或8192x8192，输出按官方档位表为准。'),
  heading('Nano Banana 3：透明背景与官方新增能力'),
  table(['generationConfig.imageConfig字段', '可用值', '用途'], [
    ['`background`', '`auto`、`opaque`、`transparent`', '`transparent`生成带Alpha的RGBA PNG；`auto`由模型根据提示和输入决定透明或不透明；该参数仅属于Nano Banana 3'],
    ['`task`', '`UPSCALE`', '直接将输入图片放大到2K、4K或8K，尽量保持原构图与比例；官方支持一次处理1–14张图片'],
    ['`task`', '`SVG_LAYERING`', '生成可编辑分层SVG，并同时返回扁平PNG预览；官方要求单轮调用']
  ]),
  paragraph('官方还列出文字指令分层（3–6个全画布图层）、透明背景物体分割、硬遮罩编辑和Google Search图像Grounding。分层与分割通过提示词描述目标；硬遮罩编辑要按官方BASE_IMAGE/MASK元数据格式提供图片。不要把这些功能误写成Nano Banana 2、2.1或Pro都支持。'),
  heading('Nano Banana 3透明PNG请求示例'),
  paragraph('以下使用本站的nano-banana-3别名和Gemini原生generateContent入口，其他请求字段与香蕉图生图保持一致。'),
  { type: 'code', lang: 'bash', value: `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1beta/models/nano-banana-3:generateContent' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  -H 'Prefer: respond-async' \\
  --data '{"contents":[{"role":"user","parts":[{"text":"一个橘子形状的应用图标，正面居中，边缘清晰，不添加投影"}]}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"1:1","imageSize":"2K","background":"transparent"}}}'` },
  note('透明输出选择PNG并检查返回图片的Alpha通道。Google官方模型代码是gemini-nano-banana-3；本站请求URL使用在NewAPI模型列表中显示的nano-banana-3。'),
  heading('Google官方资料'),
  table(['主题', '官方文档'], [
    ['Nano Banana 3模型代码、输入输出与官方能力', 'https://ai.google.dev/gemini-api/docs/models/gemini-nano-banana-3'],
    ['generateContent参数、透明背景与各比例像素尺寸', 'https://ai.google.dev/gemini-api/docs/image-generation']
  ]),
  heading('Nano Banana 2.1完整请求'),
  paragraph('下面是新增型号的16:9、2K创建请求。添加Prefer请求头后返回网关异步任务，随后按poll_url查询。'),
  { type: 'code', lang: 'bash', value: `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1beta/models/nano-banana-2.1:generateContent' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  -H 'Prefer: respond-async' \\
  --data '{"contents":[{"role":"user","parts":[{"text":"花店门口的清晨插画，柔和日光，横版构图"}]}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"16:9","imageSize":"2K"}}}'` },
  heading('512档位：仅Nano Banana 2'),
  paragraph('以下JSON只用于nano-banana-2:generateContent，不发送给2.1或Pro。'),
  json({ contents: [{ role: 'user', parts: [{ text: '一个橘子图标，白色背景' }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1', imageSize: '512' } } })
];
export const BANANA_REFERENCE_BLOCKS = [
  paragraph('文字与参考图放在同一个contents[0].parts数组里，第一项写生成或编辑要求。参考图支持本地图片Base64（inlineData）和图片URL（fileData）；每张图单独一个part，同一个part不同时放inlineData与fileData。'),
  table(['输入来源', '字段', '内容'], [
    ['本地图片或已有Base64', 'inlineData.mimeType + inlineData.data', '实际MIME和纯Base64，不含Data URL前缀'],
    ['远程图片URL', 'fileData.mimeType + fileData.fileUri', '实际MIME和图片HTTPS直链，无需客户端下载、编码'],
    ['多张参考图', '多个inlineData / fileData part', '可按各图来源分别选择；香蕉系列单次最多14张']
  ]),
  heading('本地参考图：inlineData'),
  json({ contents: [{ role: 'user', parts: [
    { text: '保留第一张图的人物，使用第二张图的服装，背景改成纯白' },
    { inlineData: { mimeType: 'image/png', data: '<FIRST_IMAGE_BASE64>' } },
    { inlineData: { mimeType: 'image/jpeg', data: '<SECOND_IMAGE_BASE64>' } }
  ] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4', imageSize: '2K' } } }),
  heading('URL图生图：fileData'),
  paragraph('使用fileData.fileUri填写图片URL，不把URL写入inlineData.data，也不在请求顶层添加images。下面将远程图片作为参考，四款型号均使用同一请求结构，切换时替换URL中的完整模型名称。'),
  { type: 'code', lang: 'bash', value: `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1beta/models/nano-banana-2.1:generateContent' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  -H 'Prefer: respond-async' \\
  --data '${JSON.stringify({
    contents: [{ role: 'user', parts: [
      { text: '参考图片中的商品外观，生成一张简洁的商业海报，背景为浅蓝色' },
      { fileData: { mimeType: 'image/png', fileUri: 'https://example.com/product.png' } }
    ] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4', imageSize: '2K' } }
  }, null, 2)}'` },
  table(['检查项', '要求'], [
    ['格式', 'PNG、JPEG或WebP，mimeType与实际内容一致'],
    ['Base64', '不含Data URL前缀，不把URL或文件名放入data'],
    ['URL', '必须直接返回图片，不能是网页、网盘预览页、本机地址或需要Cookie登录的链接；签名链接需在排队与生成期间有效'],
    ['多图顺序', '提示词中的第一张、第二张对应所有图片part的排列顺序，与使用inlineData还是fileData无关'],
    ['数量', '香蕉系列型号总输入最多14张参考图，不将参考图数量等同于输出数量'],
    ['体积', 'URL减少请求体积，但不绕过图片数量及文件大小限制；Base64约比原文件大三分之一，大图先压缩，413后不要原样重复提交']
  ]),
  heading('图片编辑：换背景、局部修改与多图组合'),
  paragraph('nano-banana-2、nano-banana-2.1和nano-banana-pro均支持基于参考图的图片编辑，仍调用本页generateContent接口。把原图作为参考图传入，text明确写出要修改的内容和必须保留的部分；URL与Base64两种输入都可用于编辑。'),
  table(['编辑目标', '提示词写法'], [
    ['更换背景', '保留商品的形状、颜色和标签，仅将背景替换为白色摄影棚'],
    ['局部修改', '仅将人物手中的杯子改为蓝色，保留人物面容、姿态、衣服与其他区域'],
    ['修改文字', '将招牌上的文字替换为“橘子汽水”，保留招牌材质、透视与环境'],
    ['多图组合', '保留第一张图的人物外观，换上第二张图的服装，不改变人物姿态']
  ]),
  { type: 'code', lang: 'bash', value: `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1beta/models/nano-banana-pro:generateContent' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  -H 'Prefer: respond-async' \\
  --data '${JSON.stringify({
    contents: [{ role: 'user', parts: [
      { text: '编辑第一张图：保持人物面容、姿态与背景不变，只将衣服换成第二张图的款式与颜色' },
      { fileData: { mimeType: 'image/png', fileUri: 'https://example.com/person.png' } },
      { fileData: { mimeType: 'image/jpeg', fileUri: 'https://example.com/clothes.jpg' } }
    ] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4', imageSize: '2K' } }
  }, null, 2)}'` },
  note('这里的局部修改通过文字指令表达，不使用GPT Images接口的mask字段，也不承诺未修改区域逐像素一致。需要继续编辑时，把上一次结果作为新参考图再次提交；异步任务编号用于查询结果，不是编辑会话编号。'),
  heading('参考图组合与主体一致性'),
  table(['型号', '物体参考', '人物一致性参考', '独立风格参考', '总上限'], [
    ['nano-banana-2', '最多10张', '最多4张', '使用提示词描述风格', '14张'],
    ['nano-banana-2.1', '最多10张', '最多4张', '使用提示词描述风格', '14张'],
    ['nano-banana-pro', '最多6张', '最多5张', '最多3张', '14张'],
    ['nano-banana-3', '最多10张', '最多4张', '使用提示词描述风格', '14张']
  ]),
  note('上表描述参考主体的高保真组合能力，不表示一定逐像素保留原图。Nano Banana 3、2.1与2支持最多10张物体图和最多4张角色一致性图；Pro支持最多6张物体图、5张角色图和3张风格图。所有inlineData与fileData图片合计不超过14项。')
];

export const SEEDREAM_MODEL_BLOCKS = [
  table(['模型名称', '接口', '尺寸档位', '参考图上限'], [['seedream-5-pro', 'Images文生图与图片编辑', '1K、2K', '最多10张']]),
  paragraph('文生图使用JSON，图片编辑使用multipart/form-data；不需要封装香蕉的contents，也不需要在服务器增加图片格式转换服务。')
];
export const SEEDREAM_PARAMETER_BLOCKS = [
  table(['字段', '类型', '要求 / 默认建议', '说明'], [
    ['model', 'string', '必填', 'seedream-5-pro'],
    ['prompt', 'string', '必填', '生成内容；编辑时按顺序说明参考图用途与保留细节'],
    ['size', 'string', '建议1024x1024', '使用下表具体宽高，不发送1K、2K或16:9'],
    ['image / image[]', '文件', '图生图必填', '单图用image，多图重复image[]；最多10张PNG/JPEG/WebP参考图'],
    ['n', 'integer', '建议1', '输出数量，多次生成分别保存任务编号，不等同于参考图数量'],
    ['response_format', 'string', '建议b64_json', '读取data[].b64_json或data[].url，以实际响应为准'],
    ['quality', 'string', '基础示例省略', '不用GPT Image的xhigh/max，也不靠quality选择分辨率'],
    ['background / mask', '扩展字段', '基础示例不传', '当前公开接入不承诺透明背景或局部遮罩能力；替换背景写入prompt']
  ]),
  heading('Seedream比例与具体尺寸'),
  paragraph('支持1K和2K，下表列出8种常用比例的size。不要使用4K尺寸，或直接复制香蕉的5504x3072等尺寸。'),
  table(['比例', '1K：size', '2K：size'], IMAGE2_SIZE_ROWS.map(([ratio, small, medium]) => [ratio, small, medium])),
  note('最多10张参考图，size使用英文x分隔。21:9会作像素对齐，输出以返回图片实际宽高为准。')
];
