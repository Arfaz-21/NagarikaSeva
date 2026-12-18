const test = require('node:test')
const assert = require('node:assert/strict')
const { VoiceChatService } = require('./voiceChatService')

test('combined document and offline questions use local records', async () => {
  const chat = new VoiceChatService({ llmProvider: { chat: () => assert.fail('unexpected model call') } })
  const result = await chat.handleChat({
    message: 'What documents do I need for an income certificate and where can I apply offline?',
    language: 'en',
  })
  assert.match(result.reply, /Proof of Identity/)
  assert.ok(result.reply.includes(result.serviceGuidance.offlineSteps[0].details))
})

test('local speech produces playable WAV for both languages and rejects unsupported input', async t => {
  const { createApp } = require('../../app')
  const server = createApp().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await require('node:events').once(server, 'listening')
  const speak = (language, text) => fetch(`http://127.0.0.1:${server.address().port}/api/voice/speak`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, text }),
  })
  for (const [language, text] of [['hi', 'नमस्ते'], ['kn', 'ನಮಸ್ಕಾರ']]) {
    const response = await speak(language, text)
    assert.equal(response.status, 200)
    const wav = Buffer.from(await response.arrayBuffer())
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
    assert.ok(wav.subarray(44).some(byte => byte > 0))
  }
  assert.equal((await speak('invalid', 'hello')).status, 400)
})

test('exact certificate questions use the requested procedure without model inference', async () => {
  const chat = new VoiceChatService({ llmProvider: { chat: () => assert.fail('unexpected model call') } })
  for (const mode of ['online', 'offline']) {
    const message = 'How do I apply for an income certificate' + (mode === 'offline' ? ' offline?' : '?')
    const result = await chat.handleChat({ message, language: 'en' })
    assert.equal(result.provider, 'service-knowledge')
    assert.ok(result.reply.includes(result.serviceGuidance[mode + 'Steps'][0].details))
  }
})

test('specific circumstances still go to the model', async () => {
  const chat = new VoiceChatService({
    llmProvider: { chat: async () => ({ content: 'Ask a follow-up.', provider: 'stub' }) },
  })
  const result = await chat.handleChat({
    message: 'How do I apply for an income certificate without documents?',
    language: 'en',
  })
  assert.equal(result.provider, 'stub')
})
