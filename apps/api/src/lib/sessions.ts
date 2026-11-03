import { randomBytes } from 'node:crypto'
import type { PrismaClient,User } from '@prisma/client'
import { credentialVersion,digest } from './platform.js'
export async function issue(prisma:PrismaClient,user:User) {
  return prisma.$transaction(async tx=>{
    await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',user.id)
    const current=await tx.user.findUnique({where:{id:user.id}})
    if(!current||credentialVersion(current)!==credentialVersion(user))throw new Error('Credential changed')
    await tx.authSession.deleteMany({where:{userId:user.id,expiresAt:{lte:new Date()}}})
    if(await tx.authSession.count({where:{userId:user.id}})>=20)throw new Error('Session slots busy')
    const sid=randomBytes(32).toString('base64url'),seconds=user.role==='CHILD'?86400:28800
    await tx.authSession.create({data:{idHash:digest(sid),userId:user.id,version:credentialVersion(current),
      expiresAt:new Date(Date.now()+seconds*1000)}})
    return {sid,seconds}
  })
}
export async function verify(prisma:PrismaClient,sid:unknown,userId:string) {
  if(typeof sid!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(sid))return null
  const row=await prisma.authSession.findUnique({where:{idHash:digest(sid)},include:{user:true}})
  if(!row||row.userId!==userId||row.expiresAt<=new Date()||row.version!==credentialVersion(row.user))return null
  return row.user
}
export async function revoke(prisma:PrismaClient,sid:unknown) {
  if(typeof sid==='string'&&/^[A-Za-z0-9_-]{43}$/.test(sid))
    await prisma.authSession.deleteMany({where:{idHash:digest(sid)}})
}
