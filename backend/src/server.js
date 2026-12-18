const http = require('http')
const config = require('./config/env')
const { createApp } = require('./app')
const { OllamaProvider } = require('./services/llm/ollamaProvider')

const llmProvider = new OllamaProvider()
const app = createApp({ llmProvider })

let warmedUp = false
function triggerWarmup() {
  if (warmedUp) return
  warmedUp = true
  llmProvider.warmUp()
}

// Listen on both IPv4 and IPv6 loopback so both localhost and 127.0.0.1 work on Windows
const ipv4Server = http.createServer(app)
ipv4Server.listen(config.port, '127.0.0.1', () => {
  console.log(
    `SevaMitra backend listening on http://127.0.0.1:${config.port} (provider=${config.llmProvider}, model=${config.ollamaModel})`
  )
  triggerWarmup()
})

const ipv6Server = http.createServer(app)
ipv6Server.on('error', () => {
  // Ignore if IPv6 loopback is unavailable or already bound on this host.
})
ipv6Server.listen(config.port, '::1', () => {
  console.log(`SevaMitra backend also listening on http://[::1]:${config.port}`)
  triggerWarmup()
})
