import { neon } from '@neon/ai-sdk-provider'
import { webhooks } from '@trigger.dev/sdk'
import { chat } from '@trigger.dev/sdk/ai'

type TelegramUpdate = {
  update_id: number
  message?: {
    chat: { id: number }
    message_id: number
    message_thread_id?: number
    from?: { id: number; is_bot: boolean }
    text?: string
    caption?: string
  }
}

export const telegramEndpoint = webhooks.endpoint.define({
  id: 'telegram',
  source: webhooks.custom<TelegramUpdate>({
    scheme: 'shared-secret',
    placement: 'header',
    fieldName: 'X-Telegram-Bot-Api-Secret-Token',
    idempotencyField: { from: 'body', name: 'update_id' },
  }),
})

const telegramChannel = chat.channels.custom({
  id: 'telegram',
  endpoint: telegramEndpoint,
  filter: 'event.message.chat.id != null',
  key: 'telegram-{event.message.chat.id}-{event.message.message_thread_id || event.message.chat.id}',
  inbound: ({ message }) => {
    if (!message || message.from?.is_bot) return ''
    return (message.text ?? message.caption)?.trim() ?? ''
  },
  outbound: ({ text }) => text ? { text: text.slice(0, 4096).toWellFormed() } : null,
  send: async ({ text }, { event }) => {
    const message = event?.message
    if (!message) return {}

    const token = process.env.TELEGRAM_BOT_TOKEN
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN is missing')

    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: message.chat.id,
        message_thread_id: message.message_thread_id,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => {
      throw new Error('Telegram sendMessage request failed')
    })
    await response.body?.cancel()
    if (!response.ok) throw new Error(`Telegram sendMessage returned HTTP ${response.status}`)
    return {}
  },
})

export const telegramAgent = chat.agent({
  id: 'telegram-agent',
  channels: [telegramChannel],
  // Trigger.dev's default transcript storage restores history across runs.
  run: async ({ messages, signal, streamText }) => streamText({
    model: neon('gpt-oss-20b'),
    instructions: 'Reply concisely in the language of the user. Use plain text suitable for Telegram.',
    messages,
    maxOutputTokens: 1024,
    maxRetries: 0,
    abortSignal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  }),
})
