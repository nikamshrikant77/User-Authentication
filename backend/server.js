import { config as loadEnv } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { createVerifier, readConfig } from './config/cognito.js'

loadEnv({ path: fileURLToPath(new URL('.env', import.meta.url)), quiet: true })

try {
  const config = readConfig(process.env)
  const app = createApp({ verifier: createVerifier(config), frontendOrigin: config.frontendOrigin })
  const server = app.listen(config.port, '127.0.0.1')
  server.on('listening', () => {
    console.log(`API listening at http://127.0.0.1:${config.port}`)
  })
  server.on('error', (error) => {
    console.error('Could not start API:', error.message)
    process.exitCode = 1
  })
} catch (error) {
  console.error('Invalid backend configuration:', error.message)
  process.exitCode = 1
}