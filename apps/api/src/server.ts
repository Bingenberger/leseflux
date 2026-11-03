import { buildApp } from './app.js'

if (!process.env.JWT_SECRET && !process.env.JWT_SECRET_FILE) {
  console.error('FATAL: JWT_SECRET ist nicht gesetzt. Server wird nicht gestartet.')
  process.exit(1)
}

const PORT = parseInt(process.env.PORT ?? '3001')
const HOST = process.env.HOST ?? '0.0.0.0'

const app = buildApp()

app.listen({ port: PORT, host: HOST }, (err, address) => {
  if (err) {
    app.log.error('Server start failed')
    process.exit(1)
  }
  app.log.info(`Server läuft auf ${address}`)
})

for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{app.close().then(()=>process.exit(0)).catch(()=>process.exit(1))})
