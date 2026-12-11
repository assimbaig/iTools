(() => {
  const form=document.querySelector('#document-form');
  const tool=documentTools.get(form.dataset.tool);
  const controls=document.querySelector('#document-inputs');
  const fields=form.querySelector('fieldset');
  const output=document.querySelector('#document-result');
  const progress=document.querySelector('#document-status');
  const download=document.querySelector('#document-download');
  const copy=document.querySelector('#document-copy');
  const picture=document.querySelector('#document-preview');
  let url;

  function reset(){
    if(url)URL.revokeObjectURL(url);
    url=undefined;
    output.value='';
    output.hidden=download.hidden=picture.hidden=copy.hidden=true;
    download.removeAttribute('href');
    picture.removeAttribute('src');
    progress.textContent='';
  }

  for(const [title,type,options] of tool.fields){
    const label=document.createElement('label');
    const control=document.createElement(Array.isArray(type)?'select':'input');
    if(Array.isArray(type)){
      type.forEach(option=>control.append(new Option(option,option)));
    }else{
      control.type=type;
      if(type==='file'){
        control.accept=options.accept;
        control.multiple=options.multiple;
      }
      if(type==='number'){
        control.min='1';
        control.step='1';
        control.inputMode='numeric';
        control.value=options;
      }
      if(type==='text'){
        control.maxLength=2000;
        control.placeholder='4, 1-3';
      }
    }
    control.required=true;
    label.append(title,control);
    controls.append(label);
  }
  form.addEventListener('change',reset);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    reset();
    fields.disabled=true;
    progress.textContent='Processing file…';
    try{
      let size=0;
      const args=[...controls.querySelectorAll('input,select')].map(control=>{
        if(control.type==='file'){
          const files=[...control.files];
          size+=files.reduce((total,file)=>total+file.size,0);
          return control.multiple?files:files[0];
        }
        return control.type==='number'?control.valueAsNumber:control.value;
      });
      if(size>40*1024*1024)throw Error('Select files totalling up to 40 MB.');
      const result=await tool.calculate(...args,message=>{
        if(typeof message.status==='string')progress.textContent=message.status+
          (typeof message.progress==='number'?' · '+Math.round(message.progress*100)+'%':'')+'…';
      });
      if(result?.blob){
        url=URL.createObjectURL(result.blob);
        download.href=url;
        download.download=result.filename;
        download.textContent='Download '+result.filename;
        download.hidden=false;
        if(result.blob.type.startsWith('image/')){
          picture.src=url;
          picture.hidden=false;
        }
      }
      const text=result?.text??(typeof result==='string'?result:'');
      if(text){
        output.value=text;
        output.hidden=copy.hidden=false;
      }
      progress.textContent='Finished.';
    }catch(error){progress.textContent=error?.message||'Could not process the selected file.';}
    finally{fields.disabled=false;}
  });
  copy.addEventListener('click',async ()=>{
    try{await navigator.clipboard.writeText(output.value);progress.textContent='Text copied.';}
    catch{output.focus();output.select();progress.textContent='Select and copy the result text.';}
  });
})();
