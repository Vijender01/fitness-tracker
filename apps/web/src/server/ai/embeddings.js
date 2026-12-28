// Embeddings + vector memory (pgvector on Neon, JSON fallback).
// Provider: Hugging Face Inference (all-MiniLM-L6-v2, 384-dim) when HF_API_KEY
// is set; otherwise a local deterministic hashing embedding (labelled
// 'local-hash-fallback') so the pipeline works with no key. Fallback vectors
// are only comparable with other fallback vectors.
import {db} from '@/lib/db';
export const DIM=384;
function hashEmbed(text){
  const v=new Array(DIM).fill(0);
  const toks=String(text).toLowerCase().match(/[a-z0-9]+/g)||[];
  for(const t of toks){let h=2166136261;for(const c of t){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
    v[Math.abs(h)%DIM]+=1;v[Math.abs(h>>8)%DIM]+=0.5;}
  const n=Math.sqrt(v.reduce((a,x)=>a+x*x,0))||1;return v.map(x=>x/n);
}
export async function embedText(text){
  const key=process.env.HF_API_KEY;
  if(key){try{
    const r=await fetch('https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction',
      {method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
       body:JSON.stringify({inputs:text})});
    if(r.ok){const j=await r.json();const vec=Array.isArray(j[0])?j[0]:j;
      if(Array.isArray(vec)&&vec.length===DIM)return{vector:vec,source:'huggingface'};}
  }catch{}}
  return{vector:hashEmbed(text),source:'local-hash-fallback'};
}
let vecReady=null;
async function ensureVector(){
  if(vecReady!==null)return vecReady;
  try{
    await db.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS vector');
    await db.$executeRawUnsafe(`ALTER TABLE "MemoryEmbedding" ADD COLUMN IF NOT EXISTS embedding_vec vector(${DIM})`);
    vecReady=true;
  }catch{vecReady=false;}
  return vecReady;
}
export async function storeMemory(userId,kind,text,metadata={}){
  const {vector,source}=await embedText(text);
  const row=await db.memoryEmbedding.create({data:{userId,kind,text,embedding:vector,embeddingSource:source,metadata}});
  let pgvector=false;
  if(await ensureVector()){
    try{await db.$executeRawUnsafe(`UPDATE "MemoryEmbedding" SET embedding_vec=$1::vector WHERE id=$2`,
      `[${vector.join(',')}]`,row.id);pgvector=true;}catch{}
  }
  return{id:row.id,source,pgvector};
}
const cosine=(a,b)=>{let d=0,na=0,nb=0;for(let i=0;i<Math.min(a.length,b.length);i++){d+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i];}
  return d/((Math.sqrt(na)*Math.sqrt(nb))||1);};
export async function searchMemories(userId,query,limit=5){
  const {vector,source}=await embedText(query);
  if(await ensureVector()){
    try{
      const rows=await db.$queryRawUnsafe(
        `SELECT id,kind,text,"embeddingSource",1-(embedding_vec<=>$1::vector) AS score
         FROM "MemoryEmbedding" WHERE "userId"=$2 AND embedding_vec IS NOT NULL
         ORDER BY embedding_vec<=>$1::vector LIMIT $3`,
        `[${vector.join(',')}]`,userId,limit);
      if(rows.length)return{engine:'pgvector',source,results:rows.map(r=>({...r,score:+r.score}))};
    }catch{}
  }
  const rows=await db.memoryEmbedding.findMany({where:{userId},orderBy:{createdAt:'desc'},take:200});
  const results=rows.filter(r=>Array.isArray(r.embedding))
    .map(r=>({id:r.id,kind:r.kind,text:r.text,embeddingSource:r.embeddingSource,score:cosine(vector,r.embedding)}))
    .sort((a,b)=>b.score-a.score).slice(0,limit);
  return{engine:'json-cosine-fallback',source,results};
}
