// Generated whitelist. Resolve quantities from dimensions instead of trusting pasted totals.
const takeoffUnits = {"footing-estimate":"m³","slab-concrete":"m³","beam-concrete":"m³","column-concrete":"m³","wall-surface-area":"m²","rectangular-formwork-area":"m²","tile-quantity":"tiles","paint-coverage":"L","brick-wall-quantity":"bricks","panel-area-estimate":"m²","linear-material-with-waste":"m","rectangular-sump-capacity":"L","trench-backfill-volume":"m³","earthwork-by-average-end-area":"m³","road-surfacing-quantity":"t"};
function readTakeoff(hash){
  if(hash.length>450)return null;
  const data=new URLSearchParams(hash.slice('#takeoff?'.length));
  const id=data.get('id');
  if(!Object.hasOwn(takeoffUnits,id))return null;
  const parts=(data.get('values')||'').split(',');
  if(parts.some(p=>!/^\d+(\.\d+)?(e[+-]?\d+)?$/i.test(p)))return null;
  const v=parts.map(Number);
  try{
    const calculator=model(id),r=calculator.solve(v);
    if(!r.every(q=>Number.isFinite(q)&&q>0))return null;
    const [length,width,depth,thickness,diameter,barLength,bars]=v;
    if(calculator.footing)return [
      {group:0,description:'Footing excavation',dimensions:{length,width,depth,count:1}},
      {group:1,description:'Footing concrete',dimensions:{length,width,thickness,count:1}},
      {group:2,description:'Footing reinforcement',dimensions:{diameter,length:barLength,count:bars}}
    ];
    if(['slab-concrete','beam-concrete','column-concrete'].includes(id))
      return [{group:1,description:calculator.item.name,dimensions:{length,width:id==='slab-concrete'?width:width/1000,thickness:depth,count:v[3]}}];
    return [{group:3,description:calculator.item.name,dimensions:{measured:r[0],unit:takeoffUnits[id]}}];
  }catch{return null;}
}
