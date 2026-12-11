const heading = value => ({ type: 'heading', value });
const paragraph = value => ({ type: 'paragraph', value });
const note = value => ({ type: 'note', value });
const table = (headers, rows) => ({ type: 'table', headers, rows });
const code = (lang, value) => ({ type: 'code', lang, value });
const json = value => code('json', JSON.stringify(value, null, 2));

// 型号规格由当前渠道提供，客户端字段和异步流程沿用本站统一协议。
export const TACO_VIDEO_MODEL = {
  name: 'taco-2.0-replace',
  page: 'taco-2.0-replace',
  kind: '视频',
  protocol: 'Videos'
};

export const TACO_VIDEO_BLOCKS = [
  heading('TACO 2.0 Replace：视频替换'),
  paragraph('`taco-2.0-replace`用于基于输入视频进行内容替换，输出分辨率为1080p。提交待替换的源视频、参考图片与替换要求；可增加音频参考，并在提示词中说明素材各自的用途。'),
  table(['项目', '规格'], [
    ['模型名称', '`taco-2.0-replace`'],
    ['输出分辨率', '1080p'],
    ['生成时长', '5–60秒'],
    ['参考图片', '最多10张'],
    ['源/参考视频', '最多10条'],
    ['参考音频', '最多10条'],
    ['视频创建', '`POST https://api.xn--v5z30ywuk.com/v1/videos`'],
    ['默认异步查询', '`GET /v1/tasks/{async_task_id}`，优先使用提交响应的`poll_url`'],
    ['普通视频任务查询', '`GET https://api.xn--v5z30ywuk.com/v1/videos/{task_id}`'],
    ['普通视频任务下载', '`GET https://api.xn--v5z30ywuk.com/v1/videos/{task_id}/content`']
  ]),
  table(['字段', '类型', '规则'], [
    ['`model`', 'string', '固定填写`taco-2.0-replace`'],
    ['`prompt`', 'string', '描述替换内容，并说明输入视频、图片、音频各自的用途'],
    ['`video_urls`', 'string[]', '最多10条，必须包含待替换的源视频；使用可访问的HTTP(S)媒体URL'],
    ['`image_urls`', 'string[]', '至少1张、最多10张；用于指定人物、商品、场景或替换素材；示例使用可公开访问的HTTP(S)图片URL'],
    ['`audio_urls`', 'string[]', '最多10条；可用于音频参考，使用可访问的HTTP(S)媒体URL'],
    ['`duration`', 'integer', '5–60秒'],
    ['`resolution`', 'string', '固定使用`1080p`'],
    ['`aspect_ratio`', 'string', '可选画面比例，例如`16:9`或`9:16`']
  ]),
  heading('TACO 2.0 Replace请求示例'),
  code('bash', `curl --fail-with-body --max-time 120 'https://api.xn--v5z30ywuk.com/v1/videos' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  -H 'Prefer: respond-async' \\
  --data '{
  "model": "taco-2.0-replace",
  "prompt": "保留输入视频的镜头运动和场景布局，将画面中的轿车替换为红色跑车；参考图片用于车辆外观，参考音频用于背景节奏",
  "video_urls": ["https://cdn.example.com/source.mp4"],
  "image_urls": ["https://cdn.example.com/car-reference.jpg"],
  "audio_urls": ["https://cdn.example.com/music-reference.mp3"],
  "duration": 10,
  "resolution": "1080p",
  "aspect_ratio": "16:9"
}'`),
  note('图片、视频、音频分别填写`image_urls`、`video_urls`、`audio_urls`。源视频必须使用HTTP(S)媒体链接，不能使用Base64、Data URI、blob地址或本机路径。西米露会先上传本地素材再提交URL；自行接入时也应先取得服务端可访问的素材URL。'),
  heading('默认异步查询与结果下载'),
  paragraph('与西米露默认行为一致，提交时添加`Prefer: respond-async`。接口返回HTTP 202及`async_`任务编号；立即保存编号与`poll_url`，受理后只查询同一任务，不要重复提交生成。以下为响应结构示例，地址可能是相对路径或本站完整URL，以实际响应为准。'),
  json({
    id: 'async_example', task_id: 'async_example', object: 'video_generation',
    status: 'pending', model: 'taco-2.0-replace',
    poll_url: '/v1/tasks/async_example', request_path: '/v1/videos'
  }),
  code('bash', `curl --fail-with-body --max-time 30 'https://api.xn--v5z30ywuk.com/v1/tasks/async_example' \\
  -H "Authorization: Bearer $WENYUN_API_KEY"`),
  paragraph('查询顶层`status`：`pending`、`processing`、`waiting`表示仍在处理；`succeeded`表示成功；`failed`或`cancelled`时读取`error.message`并停止查询。按`Retry-After`提示等待，没有提示时每5秒查询一次。HTTP 200仅表示查询成功，不代表视频生成完成。'),
  json({
    id: 'async_example', task_id: 'async_example', status: 'succeeded',
    model: 'taco-2.0-replace', result_expired: false,
    media: [{ kind: 'video', content_type: 'video/mp4', url: 'https://api.xn--v5z30ywuk.com/v1/tasks/async_example/media/0' }]
  }),
  code('bash', `curl --fail-with-body --max-time 300 'https://api.xn--v5z30ywuk.com/v1/tasks/async_example/media/0' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  --output result.mp4`),
  paragraph('成功后确认`result_expired`不是true，再使用响应中`media`列表的视频URL下载。上面的下载地址只演示结构，实际请求必须使用当前任务返回的URL。只向本站鉴权接口发送API Key；第三方结果直链不附带Key。查询中断可用已保存的任务号恢复。'),
  heading('未启用网关异步时的普通视频任务'),
  paragraph('省略`Prefer: respond-async`时，保存返回的普通视频任务`id`，使用`GET /v1/videos/{id}`查询。该流程以`queued`、`in_progress`、`completed`、`failed`表示状态；不要将它与`async_`任务的`succeeded`状态或查询路径混用。受理响应示例：'),
  json({
    id: 'task_example', object: 'video', model: 'taco-2.0-replace',
    status: 'queued'
  }),
  code('bash', `curl --fail-with-body --max-time 30 'https://api.xn--v5z30ywuk.com/v1/videos/<TASK_ID>' \\
  -H "Authorization: Bearer $WENYUN_API_KEY"`),
  json({
    id: 'task_example', object: 'video', status: 'completed', progress: '100',
    url: 'https://api.xn--v5z30ywuk.com/v1/videos/task_example/content'
  }),
  paragraph('上例是本站视频适配器转换后的响应结构。查询到`completed`后，使用`GET /v1/videos/{task_id}/content`携带本站鉴权下载；失败时读取`error.message`。若收到`{code,message,data}`包装，先读取`data`中的任务字段，不能只读顶层`status`。'),
  heading('常见错误'),
  table(['错误', '处理方法'], [
    ['`subject_replace requires a source video`', '确认已提交待替换源视频，且`video_urls`不是空数组；仅有图片无法执行视频替换。素材已提交仍报此错时，联系站点支持核对该型号的素材适配。'],
    ['要求至少一张参考图片', '在`image_urls`中提供替换目标的参考图片，不能只提交源视频。'],
    ['任务有编号但未完成', '继续查询原任务的`poll_url`，按返回的状态判断；不要再次创建收费任务。'],
    ['`result_expired: true`或媒体已过期', '原任务已无法下载，及时保存成功结果；过期不会把原任务变成未完成。']
  ])
];

export const TACO_VIDEO_PAGE = {
  id: 'taco-2.0-replace',
  label: 'TACO 2.0 Replace',
  title: 'TACO 2.0 Replace 视频',
  lead: '视频替换接口、输入素材要求、参数、异步任务查询、结果下载与常见错误。',
  blocks: TACO_VIDEO_BLOCKS
};
