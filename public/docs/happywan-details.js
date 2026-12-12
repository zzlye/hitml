import { HAPPY_WAN_EXAMPLE } from './happywan-example.js?v=20261212-happywan';

const heading = value => ({ type: 'heading', value });
const paragraph = value => ({ type: 'paragraph', value });
const note = value => ({ type: 'note', value });
const table = (headers, rows) => ({ type: 'table', headers, rows });
const code = (lang, value) => ({ type: 'code', lang, value });
const json = value => code('json', JSON.stringify(value, null, 2));
const request = body => code('bash', `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1/videos' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  -H 'Prefer: respond-async' \\
  --data '${JSON.stringify(body, null, 2)}'`);

// 上架型号限定输出档位，时长下限采用本站的4秒规则。
export const HAPPY_WAN_MODELS = [
  { name: 'happywan-720p', page: 'happywan', kind: '视频', protocol: 'Videos' },
  { name: 'happywan-1080p', page: 'happywan', kind: '视频', protocol: 'Videos' }
];

export const HAPPY_WAN_SIZE_ROWS = [
  ['16:9', '1280x720', '1920x1080'],
  ['4:3', '1112x834', '1664x1248'],
  ['1:1', '960x960', '1440x1440'],
  ['3:4', '834x1112', '1248x1664'],
  ['9:16', '720x1280', '1080x1920'],
  ['21:9', '1470x630', '2206x946']
];

export const HAPPY_WAN_PAGE = {
  id: 'happywan',
  label: 'HappyWan',
  title: 'HappyWan 视频',
  lead: '720p与1080p两款型号，4–45秒生成、50图10视频10音频参考、比例尺寸、素材规格与异步任务下载。',
  blocks: [
    heading('1. 型号与输出规格'),
    table(['模型名称', '输出档位', '生成时长', '参考图片', '参考视频', '参考音频'], [
      ['`happywan-720p`', '固定720p', '4–45秒，整数', '最多50张', '最多10段', '最多10段'],
      ['`happywan-1080p`', '固定1080p', '4–45秒，整数', '最多50张', '最多10段', '最多10段']
    ]),
    paragraph('型号后缀指定固定分辨率，不表示最高分辨率；720p请求使用happywan-720p，1080p请求使用happywan-1080p。输出封装、帧率、音轨以实际文件为准；720p调用已实际返回1280x720、60fps、H.264与AAC音轨的MP4文件。'),
    note('参考图片、视频、音频分别计数，三类合计最多70份。本站参考视频总时长不得超过本次输出时长，且不能超过45秒；参考音频总时长不超过45秒。'),
    heading('2. 地址、鉴权与任务流程'),
    table(['项目', '用法'], [
      ['API Base URL', '`https://api.zzlye.xyz/v1`'],
      ['创建', '`POST /v1/videos`，JSON请求'],
      ['鉴权', '`Authorization: Bearer <API_KEY>`，Key需要视频分组权限'],
      ['异步选项', '`Prefer: respond-async`'],
      ['查询', '优先使用受理响应的`poll_url`；`async_`编号使用`GET /v1/tasks/{task_id}`'],
      ['下载', '成功后使用`media`中视频项的`url`，不要自行拼接结果文件地址']
    ]),
    code('bash', 'export WENYUN_API_KEY="<API_KEY>"'),
    code('powershell', '$env:WENYUN_API_KEY="<API_KEY>"'),
    paragraph('下方cURL示例使用Bash语法；Windows PowerShell使用curl.exe并调整换行和环境变量。每次生成只执行一个创建示例，保存任务编号后查询同一任务。'),
    heading('3. 比例与具体像素尺寸'),
    table(['aspect_ratio', 'happywan-720p', 'happywan-1080p'], HAPPY_WAN_SIZE_ROWS),
    paragraph('aspect_ratio可填写16:9、4:3、1:1、3:4、9:16、21:9或adaptive。上表列出各画幅的目标尺寸，实际宽高以输出文件为准；adaptive根据输入素材和生成意图选择画幅。不能把720p理解为所有画幅的高度都等于720。'),
    heading('4. 基础请求字段'),
    table(['字段', '类型', '规则'], [
      ['`model`', 'string', '填写上表中的完整型号'],
      ['`prompt`', 'string', '描述主体、动作、场景、镜头与声音；最多25000字符，超出部分可能被截断，建议提交前自行校验'],
      ['`duration`', 'integer', '本站使用4–45秒；普通生成显式填写，不使用2秒、3秒或小数'],
      ['`resolution`', 'string', '填写与型号一致的`720p`或`1080p`，不可跨档位'],
      ['`aspect_ratio`', 'string', '具体比例见上表；自适应使用`adaptive`'],
      ['`image_urls`', 'string[]', '普通参考图片URL，最多50张，按数组顺序编号'],
      ['`video_urls`', 'string[]', '参考视频URL，最多10段；总时长≤输出时长，且≤45秒'],
      ['`audio_urls`', 'string[]', '参考音频URL，最多10段，所有音频时长合计≤45秒']
    ]),
    paragraph('素材使用可直接读取的HTTP(S)媒体URL，排队和生成期间都必须有效。不要填写网页分享链接、blob地址或本机路径。视频不接受Base64；本页示例统一使用URL，图片与音频也无需转成Base64。'),
    heading('5. 素材格式、大小与数量'),
    table(['素材', '格式与大小', '尺寸、时长与编码', '数量'], [
      ['图片', 'JPEG/JPG、PNG、BMP、WEBP、HEIC、HEIF、TIFF、GIF；单张≤30MB', '宽、高分别为240–8000像素，长边/短边≤8；不建议使用透明图；GIF作首尾帧时仅取第一帧', '参考≤50张；首帧与尾帧各≤1张'],
      ['视频', 'MP4、MOV；单段≤200MB', '单段2–45秒，24–60fps；宽、高分别为240–4096像素，长边/短边≤8；视频H.264/AVC或H.265/HEVC，音轨AAC或MP3，MOV还支持PCM', '≤10段，时长总和≤输出时长且≤45秒'],
      ['音频', 'WAV、MP3；单段≤15MB', '单段2–45秒，所有音频总时长≤45秒', '≤10段']
    ]),
    paragraph('图片、视频、音频各自从1编号。可在提示词中使用@图1、@视频1、@音频1，或@Image1、@Video1、@Audio1；编号按各自类型的输入顺序确定，而不是把所有素材混在一起连续编号。'),
    heading('6. 文生视频'),
    request({ model: 'happywan-720p', prompt: '木桌上一颗橘子，柔和自然光，镜头缓慢推进，画面保持稳定。', duration: 4, resolution: '720p', aspect_ratio: '16:9' }),
    paragraph('生成1080p时，同时将model改为happywan-1080p、resolution改为1080p；时长和素材上限不变。'),
    heading('7. 图片、视频与音频参考'),
    request({ model: 'happywan-1080p', prompt: '保持@图1中商品的外观，场景参考@图2，动作与镜头节奏参考@视频1，背景声音参考@音频1。', duration: 10, resolution: '1080p', aspect_ratio: '16:9', image_urls: ['https://cdn.example.com/product.jpg', 'https://cdn.example.com/scene.jpg'], video_urls: ['https://cdn.example.com/motion.mp4'], audio_urls: ['https://cdn.example.com/sound.wav'] }),
    paragraph('上例的参考视频时长总和不得超过10秒。仅用图片时删除video_urls与audio_urls；仅用图片和音频时删除video_urls。50图、10视频、10音频是各自上限，不能把未使用的音频名额换成更多图片。'),
    heading('8. 扩展参数与能力边界'),
    paragraph('下表区分参数含义与本页接口已验证的返回行为。参数出现在请求体中，或创建返回HTTP 202，都不表示对应功能已经生效。'),
    table(['选项', '类型与含义', '当前使用边界'], [
      ['`generate_audio`', 'boolean，生成音频开关', '已出现false仍返回含声音AAC音轨的情况，当前不要依赖此字段获得静音视频'],
      ['`output_format`', 'string，`mp4` / `mov`', '扩展请求填写mov后仍返回MP4，按实际Content-Type与文件封装保存，不强行改成.mov扩展名'],
      ['`return_last_frame`', 'boolean，是否额外返回JPEG尾帧', '扩展请求填写true后，当前网关结果未返回尾帧图片；需要尾帧时从下载的视频中自行截取'],
      ['`watermark`', 'boolean，水印选项', '尚未完成开关效果验证，不作为已开放的控制字段'],
      ['`reference_task_type`', 'string，`auto` / `reference` / `edit` / `extend`', '文生与多参考使用本页素材字段；首尾帧、编辑及延长尚未完成本站验证，不直接照此枚举拼装请求']
    ]),
    note('不要在顶层填写audio:false：此写法已触发请求类型错误。音频参考使用audio_urls数组。extra_parameters或metadata中的附加字段也不作为功能已经生效的依据。'),
    paragraph('首帧与尾帧各最多1张，并与普通图片/视频/音频参考互斥。编辑用于保留原视频结构并修改内容；延长支持向前、向后或双向扩展，其中单向延长通常只输出新增片段，双向延长输出包含原视频的完整片段。这些扩展模式未列入本页可直接调用的示例，普通生成仍按4–45秒填写duration。'),
    heading('9. 异步受理、状态查询与结果下载'),
    paragraph('以下JSON为响应结构示例。创建返回HTTP 202并不代表视频已经完成，立即保存task_id与poll_url；查询中断后使用原编号恢复，不重新创建。'),
    json({ id: 'async_example', task_id: 'async_example', object: 'video_generation', model: 'happywan-720p', status: 'pending', poll_url: 'https://api.zzlye.xyz/v1/tasks/async_example', request_path: '/v1/videos' }),
    code('bash', `curl --fail-with-body --max-time 30 'https://api.zzlye.xyz/v1/tasks/async_example' \\
  -H "Authorization: Bearer $WENYUN_API_KEY"`),
    table(['status', '含义', '处理'], [
      ['`pending`', '已受理、等待处理', '保存任务号，继续查询同一任务'],
      ['`processing` / `waiting`', '处理中、排队或等待视频完成', '遵循Retry-After；没有提示时每5秒查询一次'],
      ['`succeeded`', '生成并归档完成', '确认result_expired为false后下载'],
      ['`failed` / `cancelled`', '失败或取消', '停止查询，读取error.code和error.message']
    ]),
    json({ id: 'async_example', task_id: 'async_example', model: 'happywan-720p', status: 'succeeded', result_expired: false, media: [{ kind: 'video', content_type: 'video/mp4', url: 'https://api.zzlye.xyz/v1/tasks/async_example/media/0' }] }),
    code('bash', `curl --fail-with-body --max-time 300 'https://api.zzlye.xyz/v1/tasks/async_example/media/0' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" --output result.mp4`),
    paragraph('下载地址使用当前任务实际返回的视频URL。本站鉴权地址携带API Key，第三方结果直链不附带Key。result_expired为true时结果已经过期；结果链接存在有效期，成功后及时保存。'),
    heading('10. 普通视频任务的查询方式'),
    paragraph('不添加Prefer: respond-async时，创建接口返回普通视频任务id。HTTP 200与queued表示任务已建立，不表示视频已经生成。保存响应体中的id；响应头X-New-Api-Task-Id是另一个内部任务编号，不能替换普通视频id来查询下面的接口。'),
    json({ id: 'task_example', object: 'video', model: 'happywan-720p', status: 'queued', progress: 0 }),
    code('bash', `curl --fail-with-body --max-time 30 'https://api.zzlye.xyz/v1/videos/task_example' \\
  -H "Authorization: Bearer $WENYUN_API_KEY"`),
    table(['普通视频status', '处理方式'], [
      ['`queued` / `in_progress`', '继续查询原id，遵循Retry-After；进度数字不代替状态判断'],
      ['`completed`', '使用内容下载入口保存结果'],
      ['`failed`', '停止查询，读取error.code和error.message']
    ]),
    code('bash', `curl --fail-with-body --max-time 300 'https://api.zzlye.xyz/v1/videos/task_example/content' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" --output result.mp4`),
    note('普通视频任务使用/v1/videos/{id}与completed，显式网关任务使用poll_url与succeeded。不要混用这两套编号、查询路径和成功状态；HTTP 200也可能返回queued、waiting或失败状态。'),
    heading('11. Node.js完整示例与任务恢复'),
    paragraph('使用Node.js 22或更新版本，保存下方代码为happywan.mjs。在新目录设置WENYUN_API_KEY后运行；创建只提交一次，任务立即保存到task.json。示例每次最多等待30分钟，本地等待结束不会取消服务端任务；查询或下载中断后传入原任务文件继续。'),
    code('bash', 'node happywan.mjs\n# 恢复已有任务，不重新生成\nnode happywan.mjs task.json\n# 切换1080p型号\nWENYUN_VIDEO_MODEL=happywan-1080p node happywan.mjs'),
    code('javascript', HAPPY_WAN_EXAMPLE),
    heading('12. 常见错误与计费'),
    table(['情况', '检查与处理'], [
      ['400 / 422', '核对4–45秒、型号档位、素材格式/数量/时长和画幅；读取完整error.message'],
      ['cannot unmarshal bool ... string', '不要把audio:false当作静音开关传入顶层；音频素材使用audio_urls字符串数组'],
      ['401 / 403', '核对Key是否有效、视频分组权限和账户可用额度'],
      ['404', '检查任务号与查询路径，使用创建时的账号查询'],
      ['429 / 临时5xx', '遵循Retry-After退避，只重试查询，不重复创建'],
      ['创建超时、连接中断', '请求可能已受理，先在账号任务日志核对已有任务'],
      ['返回HTTP 200但视频未完成', '检查顶层status；waiting或processing仍需继续查询'],
      ['成功但下载失败', '保留原任务号重试下载，不重新生成；结果过期时读取result_expired']
    ]),
    paragraph('价格以当前Key的分组报价和实际使用日志为准，不沿用其他Wan型号的参考视频免费规则。按本次输入与输出的计费规则结算，客户端等待超时不会自动取消服务端任务。')
  ]
};
