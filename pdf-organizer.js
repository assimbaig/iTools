(() => {
  const input=document.querySelector('#organizer-files');
  const grid=document.querySelector('#organizer-grid');
  const status=document.querySelector('#organizer-status');
  const counter=document.querySelector('#organizer-count');
  const downloadLink=document.querySelector('#organizer-download');
  const buttons=Object.fromEntries(['earlier','later','rotate','remove','undo','split','export'].map(action=>[
    action,document.querySelector('#organizer-'+action)
  ]));
  let pages=[],selected=new Set(),removed=[],busy=false,seq=0,outputUrl;
  function make(tag,value){
    const item=document.createElement(tag);
    item.textContent=value;
    return item;
  }
  function clearOutput(){
    if(outputUrl)URL.revokeObjectURL(outputUrl);
    outputUrl=undefined;
    downloadLink.hidden=true;
    downloadLink.removeAttribute('href');
  }
  function arrange(){
    grid.replaceChildren();
    for(const [i,page] of pages.entries()){
      const card=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';
      button.dataset.page=page.id;
      button.setAttribute('aria-pressed',selected.has(page.id));
      button.setAttribute('aria-label','Position '+(i+1)+', '+page.source.name+', source page '+(page.index+1));
      const preview=document.createElement('div');
      preview.className='page-thumb';
      if(page.preview){
        const image=document.createElement('img');
        image.src=page.preview;
        image.alt='';
        image.style.transform='rotate('+page.rotation+'deg)';
        preview.append(image);
      }else preview.textContent='Preview unavailable';
      button.append(preview,make('strong','Page '+(i+1)),make('small',page.source.name+' · '+(page.index+1)));
      button.addEventListener('click',()=>{
        if(selected.has(page.id))selected.delete(page.id);
        else selected.add(page.id);
        button.setAttribute('aria-pressed',selected.has(page.id));
        controls();
      });
      card.append(button);
      grid.append(card);
    }
    controls();
  }
  function controls(){
    counter.textContent=pages.length+' pages · '+selected.size+' selected';
    input.disabled=busy;
    grid.toggleAttribute('inert',busy);
    buttons.earlier.disabled=busy||!pages.some((page,i)=>i>0&&selected.has(page.id)&&!selected.has(pages[i-1].id));
    buttons.later.disabled=busy||!pages.some((page,i)=>i+1<pages.length&&selected.has(page.id)&&!selected.has(pages[i+1].id));
    buttons.rotate.disabled=buttons.remove.disabled=busy||selected.size===0;
    buttons.undo.disabled=busy||removed.length===0;
    buttons.export.disabled=busy||pages.length===0;
    buttons.split.disabled=busy||selected.size===0||selected.size>30;
  }
  function move(direction){
    for(let i=direction<0?1:pages.length-2;i>=0&&i<pages.length;i-=direction){
      const page=pages[i],neighbor=pages[i+direction];
      if(selected.has(page.id)&&!selected.has(neighbor.id)){
        pages[i+direction]=page;
        pages[i]=neighbor;
      }
    }
  }
  function action(run,message){
    return ()=>{
      if(busy)return;
      run();
      clearOutput();
      arrange();
      status.textContent=message;
    };
  }
  buttons.earlier.onclick=action(()=>move(-1),'Selected pages moved earlier.');
  buttons.later.onclick=action(()=>move(1),'Selected pages moved later.');
  buttons.rotate.onclick=action(()=>{
    for(const page of pages)if(selected.has(page.id))page.rotation=(page.rotation+90)%360;
  },'Selected pages rotated clockwise.');
  buttons.remove.onclick=action(()=>{
    const take=[];
    pages=pages.filter((page,index)=>{
      if(!selected.has(page.id))return true;
      take.push({page,index});
      return false;
    });
    removed=take;
    selected.clear();
  },'Selected pages removed.');
  buttons.undo.onclick=action(()=>{
    for(const {page,index} of removed)pages.splice(index,0,page);
    removed=[];
  },'Removed pages restored.');
  input.addEventListener('change',async ()=>{
    const files=Array.from(input.files);
    input.value='';
    if(!files.length||busy)return;
    busy=true;
    controls();
    let index=0;
    try{
      const sources=new Set([...pages.map(page=>page.source),...removed.map(item=>item.page.source),...files]);
      if(sources.size>12||[...sources].reduce((sum,file)=>sum+file.size,0)>40*1024*1024)fail('Use up to 12 files and 40 MB per session.');
      const imported=[];
      for(const file of files){
        if(!/\.pdf$/i.test(file.name))fail('Select PDF files.');
        status.textContent='Reading file '+(++index)+' of '+files.length+'…';
        await readPdf(file,async pdf=>{
          if(pages.length+removed.length+imported.length+pdf.numPages>120)fail('Use up to 120 pages per session.');
          for(let p=1;p<=pdf.numPages;p++){
            let preview='';
            try{
              const canvas=await pdfCanvas(pdf,p,220);
              preview=canvas.toDataURL('image/png');
              canvas.width=canvas.height=0;
            }catch{/* The page can still be exported if only its thumbnail failed. */}
            imported.push({id:String(++seq),source:file,index:p-1,rotation:0,preview});
          }
        });
      }
      pages=pages.concat(imported);
      clearOutput();
      status.textContent=imported.length+' pages added.';
    }catch(error){status.textContent=error?.message||'Could not open the PDF.';}
    finally{busy=false;arrange();}
  });
  async function save(split){
    if(busy)return;
    const chosen=split?pages.filter(page=>selected.has(page.id)):pages;
    if(!chosen.length)return;
    busy=true;
    controls();
    clearOutput();
    status.textContent='Preparing your download…';
    try{
      const {PDFDocument,degrees}=await library('pdf');
      const sources=new Map();
      for(const {source} of chosen){
        if(!sources.has(source))sources.set(source,await PDFDocument.load(await source.arrayBuffer()));
      }
      async function copy(output,items){
        const groups=new Map();
        items.forEach((item,i)=>{
          if(!groups.has(item.source))groups.set(item.source,[]);
          groups.get(item.source).push({item,i});
        });
        const copied=[];
        for(const [file,group] of groups){
          const mapped=await output.copyPages(sources.get(file),group.map(entry=>entry.item.index));
          group.forEach(({item,i},index)=>{
            const page=mapped[index];
            page.setRotation(degrees((page.getRotation().angle+item.rotation+360)%360));
            copied[i]=page;
          });
        }
        copied.forEach(page=>output.addPage(page));
        return output.save();
      }
      let blob;
      if(split){
        const Zip=await library('zip');
        const zip=new Zip();
        for(const [i,page] of chosen.entries()){
          zip.file('page-'+String(i+1).padStart(3,'0')+'.pdf',await copy(await PDFDocument.create(),[page]));
        }
        blob=new Blob([await zip.generateAsync({type:'uint8array',compression:'STORE'})],{type:'application/zip'});
      }else{
        blob=new Blob([await copy(await PDFDocument.create(),chosen)],{type:'application/pdf'});
      }
      outputUrl=URL.createObjectURL(blob);
      downloadLink.href=outputUrl;
      downloadLink.download=split?'organized-pages.zip':'organized.pdf';
      downloadLink.textContent=split?'Download ZIP':'Download PDF';
      downloadLink.hidden=false;
      status.textContent='Your file is ready.';
      downloadLink.focus();
    }catch(error){status.textContent=error?.message||'Could not prepare the download.';}
    finally{busy=false;controls();}
  }
  buttons.export.onclick=()=>save(false);
  buttons.split.onclick=()=>save(true);
  arrange();
})();
