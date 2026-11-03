import type { FastifyPluginAsync } from 'fastify'
import { ready } from '../../lib/platform.js'

const DEFAULTS = { childLoginMethods: 'QR_AND_CODE' } as const

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/health/live',async()=>({status:'ok'}))
  for(const path of ['/health','/health/ready'])fastify.get(path,async(_,reply)=>{
    const healthy=await ready(fastify.prisma)
    return reply.code(healthy?200:503).send({status:healthy?'ok':'not-ready'})
  })

  fastify.get('/settings', async () => {
    const rows = await fastify.prisma.systemSetting.findMany()
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
    return { childLoginMethods: map.childLoginMethods ?? DEFAULTS.childLoginMethods }
  })
}

export default healthRoutes
