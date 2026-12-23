export const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status })
}
export async function chat(
  { key, model, transport = fetch },
  system,
  data,
  limit = 16000,
  images = [],
) {
  if (!key) fail('请在模型设置中填写 DeepSeek API Key。')
  let response
  try {
    response = await transport('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + key,
      },
      body: JSON.stringify({
        model: images.length ? 'deepseek-flash' : model,
        thinking: { type: 'disabled' },
        max_tokens: limit,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          {
            role: 'user',
            content: images.length
              ? [
                  { type: 'text', text: JSON.stringify(data) },
                  ...images.map((image) => ({
                    type: 'image_url',
                    image_url: { url: image, detail: 'high' },
                  })),
                ]
              : JSON.stringify(data),
          },
        ],
      }),
      signal: AbortSignal.timeout(limit === 40 ? 30000 : 240000),
    })
  } catch (e) {
    if (e.name === 'TimeoutError')
      fail('本机服务正常，DeepSeek 响应超时。请稍后重试。', 504)
    fail('本机服务正常，但无法连接 DeepSeek，请检查网络后重试。', 502)
  }
  if (!response.ok)
    fail(
      {
        400: 'DeepSeek 未接受请求，请确认模型或缩短试卷内容。',
        401: 'DeepSeek 未通过密钥验证，请检查 API Key。',
        403: 'DeepSeek 拒绝了访问，请检查账号权限。',
        422: 'DeepSeek 不支持本次参数，请切换模型后重试。',
        402: 'DeepSeek 余额不足。',
        429: '调用过于频繁，请稍后重试。',
      }[response.status] ||
        'DeepSeek 请求失败（' + response.status + '），请检查模型或稍后重试。',
      502,
    )
  try {
    const result = await response.json()
    return JSON.parse(result.choices[0].message.content)
  } catch {
    fail('模型未返回完整 JSON，请分批导入或重试。', 502)
  }
}
