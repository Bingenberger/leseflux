const {load}=require('./credentials.cjs');
const {spawnSync}=require('node:child_process');
try{
 load(['DATABASE_URL']);
 const result=spawnSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--schema','prisma/schema.prisma'],
  {env:process.env,encoding:'utf8',timeout:120000});
 // Prisma errors can include connection details. Never forward their payload.
 if(result.status!==0)throw new Error('Schema job failed');
 console.log('Prisma schema verified; no accounts or training data created.');
}catch{console.error('Explicit migration failed; inspect schema/credentials/lock locally.');process.exitCode=1;}
