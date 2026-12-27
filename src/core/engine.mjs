// Inputs: validated GenRank question results, from one complete Korean edition.
export function rounds(results,min=2){
 const out=[], used=new Set()
 if(!Number.isInteger(min)||min<1||new Set(results.map(r=>[r.week_start,r.methodology_version,r.cells_4w.from_week,r.cells_4w.to_week].join('/'))).size>1)throw Error('check threshold or mixed editions')
 for(const r of results){
  const q=r.question.slug
  if(used.has(q))throw Error('duplicate question')
  used.add(q)
  const ids=new Set(r.entities.map(x=>x.id)), keys=new Set(), totals=new Map()
  for(const c of r.cells_4w.cells){
   const k=JSON.stringify([c.entity_id,c.model_id])
   if(keys.has(k)||![c.trials,c.mentions].every(Number.isSafeInteger)||c.trials<0||c.mentions<0||c.mentions>c.trials||!ids.has(c.entity_id))throw Error('invalid cell')
   keys.add(k)
   if(!c.trials)continue
   const v=totals.get(c.entity_id)??{hits:0,n:0}
   v.hits+=c.mentions;v.n+=c.trials;totals.set(c.entity_id,v)
  }
  const books=new Map([...totals].filter(([,v])=>v.hits>=min&&v.n>=min))
  if(books.size)out.push({q,books})
 }
 const pairs=[]
 for(const [i,a] of out.entries())for(const b of out.slice(i+1)){
  const common=[...a.books.keys()].filter(id=>b.books.has(id))
  if(!common.length)continue
  const union=a.books.size+b.books.size-common.length
  for(const id of common)pairs.push({id,a:a.q,b:b.q,left:a.books.get(id),right:b.books.get(id),common:common.length,union,distance:1-common.length/union})
 }
 return pairs.sort((a,b)=>b.distance-a.distance||Math.min(b.left.hits,b.right.hits)-Math.min(a.left.hits,a.right.hits)||JSON.stringify([a.id,a.a,a.b]).localeCompare(JSON.stringify([b.id,b.a,b.b]),'en'))
}
export function overlap(a,b){
 const tokens=t=>t.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]
 const x=new Set(tokens(a)),y=new Set(tokens(b))
 if(!x.size||!y.size)return null
 const same=[...x].filter(t=>y.has(t))
 return {same,total:new Set([...x,...y]).size}
}
