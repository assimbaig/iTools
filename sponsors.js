function activeSponsor(config,zone,today) {
  if(!Object.hasOwn(config,zone))return null;
  const entry=config[zone];
  if(!entry||!['name','description','url','start','end'].every(key=>typeof entry[key]==='string'))return null;
  const name=entry.name.trim(),description=entry.description.trim();
  if(!name||name.length>80||!description||description.length>180)return null;
  const date=day=>{
    const iso=/^\d{4}-\d{2}-\d{2}$/.test(day)?new Date(day):new Date(NaN);
    return Number.isFinite(+iso)&&iso.toISOString().slice(0,10)===day;
  };
  if(!date(entry.start)||!date(entry.end)||entry.start>entry.end||today<entry.start||today>entry.end)return null;
  let url;
  try{url=new URL(entry.url);}
  catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password)return null;
  return {name,description,url:url.href};
}
if(typeof module!=='undefined')module.exports={activeSponsor};
if(typeof document!=='undefined'){
  const date=new Date().toISOString().slice(0,10);
  document.querySelectorAll('[data-sponsor-zone]').forEach(place=>{
    const entry=activeSponsor(sponsorPlacements,place.dataset.sponsorZone,date);
    if(!entry)return;
    const label=document.createElement('p');
    label.className='sponsor-label';
    label.textContent='Paid sponsorship';
    const heading=document.createElement('h2');
    heading.textContent=entry.name;
    const copy=document.createElement('p');
    copy.textContent=entry.description;
    const link=document.createElement('a');
    link.href=entry.url;
    link.rel='sponsored noopener noreferrer';
    link.target='_blank';
    link.textContent='Visit sponsor website';
    place.append(label,heading,copy,link);
    place.hidden=false;
  });
}
