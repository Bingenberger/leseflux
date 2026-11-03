import type { FastifyPluginAsync,FastifyReply } from 'fastify'
import type { User } from '@prisma/client'
import { verify as argon2Verify } from 'argon2'
import { LoginChildSchema,LoginTeacherSchema,LoginChildCodeSchema,type LoginResponse } from '@leseflux/shared'
import { hashQrToken } from '../../lib/qr.js'
import { issue,revoke } from '../../lib/sessions.js'
import { rateLimitConfig } from '../../config.js'
const loginRateLimit={config:{rateLimit:{max:rateLimitConfig.loginMax,timeWindow:rateLimitConfig.loginWindowMs}}}
const authRoutes:FastifyPluginAsync=async fastify=>{
  async function complete(user:User,reply:FastifyReply) {
    const {sid,seconds}=await issue(fastify.prisma,user)
    const token=fastify.jwt.sign({userId:user.id,role:user.role,sid},{expiresIn:seconds})
    reply.setCookie('token',token,{httpOnly:true,secure:process.env.COOKIE_SECURE!=='false',
      sameSite:'strict',path:'/',maxAge:seconds})
    const result:LoginResponse={user:{id:user.id,role:user.role,displayName:user.displayName,email:user.email,classId:user.classId}}
    return result
  }
  fastify.post('/login-child',loginRateLimit,async(req,reply)=>{
    const body=LoginChildSchema.safeParse(req.body)
    if(!body.success)return reply.code(400).send({error:'Ungültige Eingabe'})
    const user=await fastify.prisma.user.findUnique({where:{qrTokenHash:hashQrToken(body.data.qrToken)}})
    if(!user||user.role!=='CHILD')return reply.code(401).send({error:'Ungültiger QR-Code'})
    return complete(user,reply)
  })
  fastify.post('/login-child-code',loginRateLimit,async(req,reply)=>{
    const body=LoginChildCodeSchema.safeParse(req.body)
    if(!body.success)return reply.code(400).send({error:'Ungültige Eingabe'})
    const user=await fastify.prisma.user.findUnique({where:{loginCode:body.data.loginCode}})
    if(!user||user.role!=='CHILD')return reply.code(401).send({error:'Ungültiger Code'})
    return complete(user,reply)
  })
  fastify.post('/login-teacher',loginRateLimit,async(req,reply)=>{
    const body=LoginTeacherSchema.safeParse(req.body)
    if(!body.success)return reply.code(400).send({error:'Ungültige Eingabe'})
    const user=await fastify.prisma.user.findUnique({where:{email:body.data.email}})
    if(!user||!user.passwordHash||user.role==='CHILD'||!await argon2Verify(user.passwordHash,body.data.password))
      return reply.code(401).send({error:'Ungültige Anmeldedaten'})
    return complete(user,reply)
  })
  fastify.post('/logout',async(req,reply)=>{
    try{await req.jwtVerify();await revoke(fastify.prisma,req.user.sid)}catch{}
    reply.clearCookie('token',{path:'/'});return {ok:true}
  })
  fastify.get('/me',{preHandler:fastify.authenticate},async req=>fastify.prisma.user.findUnique({
    where:{id:req.user.userId},select:{id:true,role:true,displayName:true,email:true,classId:true},
  }))
}
export default authRoutes
