const heading = value => ({ type: 'heading', value });
const paragraph = value => ({ type: 'paragraph', value });
const note = value => ({ type: 'note', value });
const table = (headers, rows) => ({ type: 'table', headers, rows });
const code = (lang, value) => ({ type: 'code', lang, value });
const json = value => code('json', JSON.stringify(value, null, 2));

// TACO型号参数按当前提供的型号规格；端点和任务结构按附件的本站协议。
export const TACO_VIDEO_MODEL = {
  name: 'taco-2.0-replace',
  page: 'video',
  kind: '视频',
  protocol: 'Videos'
};

export const TACO_VIDEO_BLOCKS = [
  heading('TACO 2.0 Replace：视频替换'),
  paragraph('`taco-2.0-replace`用于基于输入视频进行内容替换，输出分辨率为1080p。创建任务时提交替换要求和源视频；可同时提供图片、视频、音频参考，提示词中说明每项素材的用途。'),
  table(['项目', '规格'], [
    ['模型名称', '`taco-2.0-replace`'],
    ['输出分辨率', '1080p'],
    ['生成时长', '5–60秒'],
    ['参考图片', '最多10张'],
    ['参考视频', '最多10条'],
    ['参考音频', '最多10条'],
    ['视频创建', '`POST https://api.zzlye.xyz/v1/video/generations`'],
    ['任务查询', '`GET https://api.zzlye.xyz/v1/video/generations/{task_id}`']
  ]),
  table(['字段', '类型', '规则'], [
    ['`model`', 'string', '固定填写`taco-2.0-replace`'],
    ['`prompt`', 'string', '描述替换内容，并说明输入视频、图片、音频各自的用途'],
    ['`videos`', 'string[]', '最多10条；提供待替换的视频和/或视频参考，使用可访问的HTTP(S)媒体URL'],
    ['`images`', 'string[]', '最多10张；可用于指定人物、商品、场景或替换素材；支持媒体URL，也可用Base64或Data URI'],
    ['`audios`', 'string[]', '最多10条；可用于音频参考，使用可访问的HTTP(S)媒体URL'],
    ['`duration`', 'integer', '5–60秒'],
    ['`resolution`', 'string', '固定使用`1080p`'],
    ['`aspect_ratio`', 'string', '可选画面比例，例如`16:9`或`9:16`']
  ]),
  heading('TACO 2.0 Replace请求示例'),
  code('bash', `curl --fail-with-body --max-time 120 'https://api.zzlye.xyz/v1/video/generations' \\
  -H "Authorization: Bearer $WENYUN_API_KEY" \\
  -H 'Content-Type: application/json' \\
  --data '{
  "model": "taco-2.0-replace",
  "prompt": "保留输入视频的镜头运动和场景布局，将画面中的轿车替换为红色跑车；参考图片用于车辆外观，参考音频用于背景节奏",
  "videos": ["https://cdn.example.com/source.mp4"],
  "images": ["https://cdn.example.com/car-reference.jpg"],
  "audios": ["https://cdn.example.com/music-reference.mp3"],
  "duration": 10,
  "resolution": "1080p",
  "aspect_ratio": "16:9"
}'`),
  note('参考图片可使用媒体URL、Base64或Data URI；音频与视频只接受HTTP(S)媒体链接，不支持Base64或Data URI。需要上传本地音视频素材时，先使用`POST /v1/media/uploads`，再把响应中的URL填入请求。'),
  heading('异步查询与结果下载'),
  paragraph('视频任务异步执行。提交后保存响应中的`id`（旧兼容响应也可能含`task_id`），使用同一个账号的API Key查询任务。`queued`和`in_progress`表示仍在处理；查询到`completed`后再下载，`failed`时查看错误字段。'),
  json({
    id: 'task_example', object: 'video', model: 'taco-2.0-replace',
    status: 'queued', progress: 0, created_at: 1790900000,
    duration: 10, size: '1920x1080'
  }),
  code('bash', `curl --fail-with-body --max-time 30 'https://api.zzlye.xyz/v1/video/generations/<TASK_ID>' \\
  -H "Authorization: Bearer $WENYUN_API_KEY"`),
  json({
    id: 'task_example', object: 'video', model: 'taco-2.0-replace',
    status: 'completed', progress: 100, created_at: 1790900000,
    completed_at: 1790900120, expires_at: 1791072920,
    duration: 10, size: '1920x1080',
    metadata: { url: 'https://cdn.example.com/result.mp4' }
  }),
  paragraph('成功响应中的`metadata.url`是视频下载直链，无需API Key，原样请求并及时保存，附件说明结果文件保留48小时。查询请求仍需Bearer鉴权；附件中的旧路径`/v1/videos`可继续兼容，创建、查询请求格式相同。')
];
