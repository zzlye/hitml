# TACO视频适配模板

将`taco-2.0-replace.json`导入NewAPI的「视频适配」，在导入页面选择TACO实际使用的渠道，再校验预览、加入草稿并发布规则。文件中的`channel_ids`留空，避免绑定到其他站点的同编号渠道。模型规则使用映射后的上游名`taco-2.0-replace`，请与所选渠道的模型映射核对。

模板将西米露默认输入转换为上游文档的字段：

| 西米露输入 | 上游输出 |
| --- | --- |
| `image_urls` | `images` |
| `video_urls` | `videos` |
| `audio_urls` | `audios` |

其他字段保留`model`、`prompt`、`duration`、`resolution`、`aspect_ratio`。上游提交路径为`/v1/video/generations`，查询路径为`/v1/video/generations/{id}`，任务成功后从`metadata.url`读取下载地址。渠道地址和密钥仍由NewAPI渠道配置提供，文件不包含它们。

型号按当前提供的规格配置为1080p、5–60秒、最多10图/10视频/10音频。实际使用时必须连接源视频和参考图片，选择多参考素材模式。当前配置格式不能声明“至少一条源视频”或“至少一张图片”，仍需在提交前确认；`video_requires_image`只能限制带视频时必须带图。模板不添加未经确认的比例枚举、首尾帧或生成音频开关。

转换预览可用下面的请求，输出中应包含`videos`、`images`，不应再出现`video_urls`、`image_urls`：

```json
{
  "model": "taco-2.0-replace",
  "prompt": "将源视频中的轿车替换为参考图片中的红色跑车，保持原镜头运动和背景",
  "duration": 5,
  "resolution": "1080p",
  "aspect_ratio": "16:9",
  "mode": "references",
  "image_urls": ["https://cdn.example.com/car.jpg"],
  "video_urls": ["https://cdn.example.com/source.mp4"]
}
```

响应解析预览使用上游原始响应：`{"id":"upstream_task_example","status":"completed","progress":100,"metadata":{"url":"https://cdn.example.com/result.mp4"}}`，应解析为完成、进度100及结果地址。

若已有同渠道、同模型的启用规则，请编辑原行或停用冲突规则后再导入。仅导入不会改变线上行为，必须发布。配置按上游公开文档与本地NewAPI校验实现整理；通过导入与转换检查不等于已完成真实的视频替换验证。先前完成的生成任务不能证明替换模式成功，本次未额外创建收费任务。
