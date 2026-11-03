import fp from 'fastify-plugin'
import jwtPlugin from '@fastify/jwt'
import type { FastifyPluginAsync,FastifyReply,FastifyRequest } from 'fastify'
import type { JwtPayload } from '@leseflux/shared'
import { verify } from '../lib/sessions.js'
declare module 'fastify' {
  interface FastifyInstance {
    authenticate:(req:FastifyRequest,reply:FastifyReply)=>Promise<void>
    authenticateTeacher:(req:FastifyRequest,reply:FastifyReply)=>Promise<void>
  }
}
declare module '@fastify/jwt' {interface FastifyJWT {payload:JwtPayload;user:JwtPayload}}
const authPlugin:FastifyPluginAsync=fp(async fastify=>{
  const secret=process.env.JWT_SECRET
  if(!secret||secret.length<32)throw new Error('Private JWT key required')
  fastify.register(jwtPlugin,{secret,cookie:{cookieName:'token',signed:false}})
  fastify.decorate('authenticate',async(req,reply)=>{
    try{await req.jwtVerify()}
    catch{return void reply.code(401).send({error:'Nicht angemeldet'})}
    const user=await verify(fastify.prisma,req.user.sid,req.user.userId)
    if(!user)return void reply.code(401).send({error:'Nicht angemeldet'})
    req.user={...req.user,role:user.role}
  })
  fastify.decorate('authenticateTeacher',async(req,reply)=>{
    await fastify.authenticate(req,reply)
    if(reply.sent)return
    if(!['TEACHER','ADMIN'].includes(req.user.role))return void reply.code(403).send({error:'Keine Berechtigung'})
  })
})
export default authPlugin
