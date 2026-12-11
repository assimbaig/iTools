(() => {
  const tbody=document.querySelector('#bbs-rows');
  const status=document.querySelector('#bbs-status');
  const count=document.querySelector('#bbs-count');
  const total=document.querySelector('#bbs-total');
  const csv=document.querySelector('#bbs-csv');
  const boq=document.querySelector('#bbs-boq');
  const restore=document.querySelector('#bbs-restore');
  const draftKey='itools.bbs.draft.v1';
  const demo=[
    {mark:'F01',shape:'Straight',diameter:16,cut:2.9,bars:24},
    {mark:'F02',shape:'U',diameter:12,cut:1.6,bars:12},
    {mark:'F03',shape:'Link',diameter:10,cut:1.52,bars:28}
  ];
  let result=[];
  const format=n=>n.toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});
  function read(saved=false){
    return [...tbody.querySelectorAll('tr')].map(row=>{
      const fields=[...row.querySelectorAll('input,select')];
      const [mark,shape,diameter,cut,bars]=fields.map((field,i)=>{
        if(i<2)return field.value.trim();
        return saved?field.value:field.valueAsNumber;
      });
      return {mark,shape,diameter,cut,bars};
    });
  }
  function update(){
    try{sessionStorage.setItem(draftKey,JSON.stringify(read(true)));}
    catch{/* The schedule can still be exported without a saved draft. */}
    status.textContent='';
    csv.disabled=boq.disabled=true;
    restore.disabled=tbody.children.length>=reinforcement.maxBbsRows;
    tbody.querySelectorAll('.mark-weight').forEach(cell=>{cell.textContent='—';});
    total.textContent='—';
    count.textContent=tbody.children.length+' bar marks';
    result=[];
    if(!tbody.children.length){status.textContent='Add a bar mark to start your schedule.';return;}
    try{
      result=reinforcement.schedule(read());
      for(const [i,row] of result.entries())tbody.children[i].querySelector('.mark-weight').textContent=format(row.quantity)+' kg';
      total.textContent=format(result.reduce((sum,row)=>sum+row.quantity,0))+' kg';
      csv.disabled=boq.disabled=false;
    }catch(error){status.textContent=error.message;}
  }
  function addRow(data={mark:'',shape:'Straight',diameter:16,cut:1,bars:1},focus=false){
    if(tbody.children.length>=reinforcement.maxBbsRows)return;
    const row=tbody.insertRow();
    const fields=[
      ['Bar mark','text',data.mark],['Shape','select',data.shape],['Diameter (mm)','number',data.diameter],
      ['Cut length (m)','number',data.cut],['Quantity','number',data.bars]
    ];
    for(const [name,type,value] of fields){
      const cell=row.insertCell();
      const label=document.createElement('label');
      const heading=document.createElement('span');
      heading.textContent=name;
      const field=document.createElement(type==='select'?'select':'input');
      if(type==='select'){
        reinforcement.shapes.forEach(shape=>field.append(new Option(shape,shape)));
      }else{
        field.type=type;
        if(type==='number'){field.min='0';field.step=name==='Quantity'?'1':'any';field.inputMode='decimal';}
        else field.maxLength=30;
      }
      field.value=value;
      label.append(heading,field);
      cell.append(label);
    }
    const mass=row.insertCell();
    mass.className='mark-weight';
    const action=row.insertCell();
    const button=document.createElement('button');
    button.type='button';
    button.textContent='Remove';
    button.addEventListener('click',()=>{row.remove();restore.focus();update();});
    action.append(button);
    if(focus)row.querySelector('input').focus();
  }
  function replace(rows){
    tbody.replaceChildren();
    rows.forEach(data=>addRow(data));
    update();
  }
  let saved;
  try{saved=JSON.parse(sessionStorage.getItem(draftKey));}
  catch{/* The example opens when there is no readable draft. */}
  replace(Array.isArray(saved)&&saved.length<=reinforcement.maxBbsRows&&saved.every(row=>row&&typeof row.mark==='string')?saved:demo);
  tbody.addEventListener('input',update);
  tbody.addEventListener('change',update);
  restore.addEventListener('click',()=>{addRow(undefined,true);update();});
  document.querySelector('#bbs-example').addEventListener('click',()=>{
    if(window.confirm('Replace the current schedule with example bar marks?'))replace(demo);
  });
  csv.addEventListener('click',()=>{
    const lines=[['Bar mark','Shape','Diameter (mm)','Cut length (m)','Quantity','Theoretical mass (kg)'],
      ...result.map(({mark,shape,diameter,cut,bars,quantity})=>[mark,shape,diameter,cut,bars,quantity.toFixed(6)])];
    const blob=new Blob(['\ufeff'+lines.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'],
      {type:'text/csv;charset=utf-8'});
    const address=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=address;
    link.download='bar-bending-schedule.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(address),30000);
  });
  boq.addEventListener('click',()=>{
    if(!result.length)return;
    try{openReinforcementBoq({id:'bar-bending-schedule',rows:read()});}
    catch{status.textContent='Session storage is needed to transfer bar marks.';}
  });
})();
