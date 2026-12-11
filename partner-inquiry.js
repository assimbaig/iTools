(() => {
  const form=document.querySelector('#partner-form');
  const draft=document.querySelector('#partner-draft');
  const email=document.querySelector('#partner-email');
  const textarea=document.querySelector('#partner-message');
  const copy=document.querySelector('#copy-enquiry');
  const status=document.querySelector('#partner-status');
  form.addEventListener('input',()=>{
    draft.hidden=true;
    email.removeAttribute('href');
    status.textContent='';
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const details=new FormData(form);
    const company=details.get('company').trim(),name=details.get('name').trim();
    const placement=details.get('placement'),brief=details.get('brief').trim();
    if(!name||!company||!brief){
      status.textContent='Enter a name, company and a short campaign description.';
      return;
    }
    const body=[
      'Hello iTools team,',
      '',
      'I would like to discuss a sponsorship.',
      '',
      'Name: '+name,
      'Company: '+company,
      'Placement: '+placement,
      'Campaign details: '+brief,
      '',
      'Please share availability and the next steps.'
    ].join('\r\n');
    textarea.value=body;
    email.href='mailto:info@isurvix.com?subject='+encodeURIComponent('iTools sponsorship enquiry')+'&body='+encodeURIComponent(body);
    draft.hidden=false;
    status.textContent='Draft ready. Open your email app or copy the text.';
    email.focus();
  });
  copy.addEventListener('click',async ()=>{
    try{await navigator.clipboard.writeText(textarea.value);status.textContent='Draft copied.';}
    catch{textarea.focus();textarea.select();status.textContent='Copy the selected draft text.';}
  });
})();
