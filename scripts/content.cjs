const {load}=require('./credentials.cjs');
try{load(['DATABASE_URL']);require('../dist/scripts/seed.js');}catch{console.error('Content job failed');process.exitCode=1;}
