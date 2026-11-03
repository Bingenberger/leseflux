import Fastify from 'fastify'
import { configure,publicOrigin,ready } from './lib/platform.js'
import { staticRoutes } from './lib/static.js'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'

import prismaPlugin from './plugins/prisma.js'
import authPlugin from './plugins/auth.js'
import healthRoutes from './modules/health/routes.js'
import authRoutes from './modules/auth/routes.js'
import trainingRoutes from './modules/training/routes.js'
import teacherRoutes from './modules/teacher/routes.js'
import adminRoutes from './modules/admin/routes.js'
import diagnosticRoutes from './modules/diagnostic/routes.js'

export function buildApp() {
  configure()
  const app = Fastify({
    bodyLimit: 2*1024*1024,
    requestTimeout: 15000,
    disableRequestLogging: true,
    trustProxy: process.env.TRUSTED_PROXY_IPS?.split(',').filter(Boolean)||false,
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
      serializers: {
        req: (req) => ({ method: req.method }),
      },
    },
  })

  app.register(helmet,{contentSecurityPolicy:{directives:{
    defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'"],
    imgSrc:["'self'","data:","blob:"],fontSrc:["'self'"],connectSrc:["'self'"],
    workerSrc:["'self'","blob:"],baseUri:["'none'"],frameAncestors:["'none'"],objectSrc:["'none'"],
    upgradeInsecureRequests:null,
  }}})
  app.register(cors, {
    origin: publicOrigin(),
    credentials: true,
  })
  app.register(cookie)

  // Rate-Limiting global registrieren, aber per default NICHT aktiv (global: false).
  // Einzelne Routen aktivieren es über config.rateLimit.
  app.register(rateLimit, { global: false })

  app.register(prismaPlugin)
  app.register(authPlugin)
  let checkedAt=0,healthy=false
  const healthPaths=new Set(['/health/live','/health/ready','/api/health/live','/api/health/ready','/api/health'])
  app.addHook('onRequest',async(req,reply)=>{
    reply.header('Referrer-Policy','no-referrer').header('X-Content-Type-Options','nosniff')
    if(req.method==='OPTIONS')return
    if(!['GET','HEAD'].includes(req.method)){
      if(req.headers['x-leseflux-request']!=='1'||(req.headers.origin&&req.headers.origin!==publicOrigin()))
        return reply.code(403).send({error:'Anfrage nicht zulässig'})
    }
    if(healthPaths.has(req.url.split('?')[0]||'/'))return
    if(Date.now()-checkedAt>1000){healthy=await ready(app.prisma);checkedAt=Date.now()}
    if(!healthy)return reply.code(503).send({error:'Datenbank/Migration nicht bereit'})
  })
  app.setErrorHandler((error,_request,reply)=>{
    const status=(error as {statusCode?:number})?.statusCode
    if(typeof status==='number'&&status<500)return reply.code(status).send({error:'Ungültige Anfrage'})
    return reply.code(503).send({error:'Dienst derzeit nicht verfügbar'})
  })
  app.get('/health/live',async()=>({status:'ok'}))
  app.get('/health/ready',async(_req,reply)=>{
    const healthy=await ready(app.prisma)
    return reply.code(healthy?200:503).send({status:healthy?'ok':'not-ready'})
  })

  app.register(healthRoutes, { prefix: '/api' })
  app.register(authRoutes, { prefix: '/api/auth' })
  app.register(trainingRoutes, { prefix: '/api/training' })
  app.register(teacherRoutes, { prefix: '/api/teacher' })
  app.register(adminRoutes, { prefix: '/api/admin' })
  app.register(diagnosticRoutes, { prefix: '/api/diagnostic' })

  staticRoutes(app)
  return app
}
