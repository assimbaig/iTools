const toolDiscovery=(()=>{
  const stop=new Set('a an the to in of for from by my on i me can could should would you your please want need how much many what find tool tools calculator calculate convert conversion converter lets let help using use is are it this with and do'.split(' '));
  const shortcuts={
    'rebar-weight-calculator':'/tools/rebar-weight.html',
    'concrete-volume-calculator':'/tools/concrete-volume.html',
    'rectangular-excavation':'/tools/excavation-volume.html'
  };
  const intents=[
    {match:[/\b(?:combine|merge|join|append)\b/,/\bpdfs?\b/], picks:[['merge-pdf-files','Join multiple PDFs into one file.'],['pdf-page-organizer','Choose the page order with thumbnails.']]},
    {match:[/\b(?:rotate|reorder|organize|rearrange|delete|remove)\b/,/\b(?:pdf|pages)\b/],picks:[['pdf-page-organizer','Reorder, rotate or remove pages visually.'],['remove-pdf-pages','Remove pages by number or range.']]},
    {match:[/\b(?:scan|scans|scanned|ocr|image.only|image based)\b/,/\bpdfs?\b/],picks:[['scanned-pdf-to-text-ocr','Recognize text on scanned PDF pages.'],['pdf-to-plain-text','Extract text when the PDF already has a text layer.']]},
    {match:[/\b(?:pictures?|photos?|images?)\b/,/\b(?:read|text|ocr|extract)\b/],picks:[['free-image-ocr','Recognize text in an image.'],['batch-image-ocr','Recognize text across several images.']]},
    {match:[/\b(?:sars?|pkr|usd|eur|riyal|rupees|currency|exchange)\b/,/\b(?:rates?|money|sars?|pkr|usd|eur|riyal|rupees)\b/],picks:[['live-currency-converter','Convert using the daily reference rates.']]},
    {match:[/\b(?:solar|panels?|modules?)\b/,/\b(?:fit|roof|rooftop|layout|space)\b/],picks:[['solar-roof-fit','Compare module layouts for your usable roof area.'],['solar-target-module-count','Find the module count needed for a target capacity.']]},
    {match:[/\b(?:loan|mortgage|amortization|borrow)\b/,/\b(?:repay|repayment|payments?|installments?|instalments?|monthly|schedule|interest|amortization)\b/],picks:[['loan-amortization','See each payment, principal and remaining balance.']]},
    {match:[/\b(?:boq|bill of quantities|quantity estimate|priced estimate)\b/],picks:[['construction-boq-builder','Price quantities and export Excel or PDF.'],['tender-price-breakdown','Add allowances and profit to priced quantities.']]},
    {match:[/\b(?:footing|foundation)\b/,/\b(?:excavat\w*|concrete|rebar|reinforcement|estimate|quantity|cost)\b/],picks:[['footing-estimate','Calculate excavation, concrete and rebar together.'],['isolated-footing','See an isolated footing and its quantities in 3D.']]},
    {match:[/\b(?:tender|bid|quotation)\b/,/\b(?:profit|markup|overhead|contingency|tax|pricing|price)\b/],picks:[['tender-price-breakdown','Calculate a tender total from costs and allowances.']]},
    {match:[/\b(?:reinforcement|rebar|steel|bar)\b/,/\b(?:bending|schedule|bbs|bar marks)\b/],picks:[['bar-bending-schedule','List bar marks, lengths, counts and steel weights.']]},
    {match:[/\b(?:pavement|asphalt|subbase|base course)\b/,/\b(?:layers?|tonnes?|materials?|takeoff|quantities|quantity)\b/],picks:[['pavement-layer-takeoff','Estimate asphalt, base and subbase quantities.']]},
    {match:[/\b(?:room|bedroom)\b/,/\b(?:finish\w*|flooring|walls?|skirting|ceiling)\b/],picks:[['room-finishes','Measure floor, wall, ceiling and skirting quantities together.']]}
  ];
  const localized=[
    ['ar','footing-estimate',/(?:قاعد|الحفر|خرسان)/u,'حاسبة كميات القاعدة الخرسانية','احسب الحفر والخرسانة ووزن حديد التسليح.'],
    ['ar','solar-roof-fit',/(?:شمسي|الألواح|الالواح)/u,'حاسبة توزيع الألواح الشمسية','قدّر عدد الألواح التي تناسب السطح.'],
    ['ar','loan-amortization',/(?:القرض|قروض|أقساط|اقساط)/u,'حاسبة أقساط القرض','راجع القسط الشهري وجدول السداد.'],
    ['ur','footing-estimate',/(?:فٹنگ|فٹینگ|کھدائی|سری[ےا])/u,'کنکریٹ فُٹنگ کی مقدار کا کیلکولیٹر','کھدائی، کنکریٹ اور سریے کی مقدار معلوم کریں۔'],
    ['ur','solar-roof-fit',/(?:شمسی|سولر|پینل)/u,'چھت پر شمسی پینل لگانے کی گنجائش','چھت میں آنے والے پینلوں کی تعداد دیکھیں۔'],
    ['ur','loan-amortization',/(?:قسط|قرض کی|ادائیگی)/u,'مقررہ شرح والے قرض کی قسط','ماہانہ قسط اور بقیہ رقم دیکھیں۔']
  ];
  const aliases={
    bbs:'bar bending schedule',ocr:'recognition text scan',doc:'document',docx:'word',
    xlsx:'excel',kwh:'energy',fx:'currency exchange',photovoltaic:'solar',pv:'solar',repayment:'payment'
  };
  const key=value=>String(value??'').normalize('NFKC').replace(/[‐‑–—]/gu,'-');
  function tokens(text){return key(text).match(/[\p{L}\p{N}°Ωµμ]+/gu)||[];}
  const normalize=text=>tokens(text).map(word=>word.toLowerCase()).join(' ');
  const noun=word=>word.endsWith('ies')&&word.length>4?word.slice(0,-3)+'y':word.length>4&&word.endsWith('s')&&!word.endsWith('ss')?word.slice(0,-1):word;
  function tokenSet(value){return new Set(tokens(value).map(word=>noun(word.toLowerCase())));}
  function safeLink(tool){
    const path=tool.href?.startsWith('./')?tool.href.slice(1):tool.href;
    if(typeof path==='string'&&/^\/(?!\/)[a-z0-9][a-z0-9/#._+-]*$/i.test(path))return path;
    if(Object.hasOwn(shortcuts,tool.slug))return shortcuts[tool.slug];
    return '/directory.html#'+encodeURIComponent(tool.slug);
  }
  function findTools(items,query,options={}){
    const limit=Math.min(30,Math.max(1,options.limit??8));
    const raw=key(query).trim().slice(0,150);
    const phrase=normalize(raw);
    if(!phrase)return [];
    const rawWords=tokens(raw);
    const important=[...new Set(rawWords.map(word=>noun(word.toLowerCase()))
      .filter(word=>!stop.has(word)&&!/^[0-9]+$/.test(word)))];
    const exactSymbols=rawWords.filter(word=>!['convert','converter'].includes(word.toLowerCase())&&!/^\d+$/.test(word)).join(' ');
    const scores=new Map();
    const enabled=item=>!options.category||item.category===options.category;
    function add(item,score,reason,details={}){
      if(!enabled(item))return;
      if((scores.get(item.slug)?.score??-1)>=score)return;
      scores.set(item.slug,{slug:item.slug,name:item.name,category:item.category,
        href:safeLink(item),reason,score,...details});
    }
    const bySlug=new Map(items.map(item=>[item.slug,item]));
    if(/\p{Script=Arabic}/u.test(raw)){
      for(const [locale,slug,pattern,title,reason] of localized){
        if(pattern.test(raw.replace(/\p{M}/gu,''))&&bySlug.has(slug)){
          const item=bySlug.get(slug);
          add(item,125+(locale==='ur'&&/[ٹڈڑںےگپچژھ]/.test(raw)?10:0),reason,
            {name:title,lang:locale,href:'/'+locale+'/tools/'+slug+'.html'});
        }
      }
    }
    for(const intent of intents){
      if(intent.match.every(pattern=>pattern.test(phrase))){
        intent.picks.forEach(([slug,reason],i)=>{
          if(bySlug.has(slug))add(bySlug.get(slug),110-i*12,reason);
        });
      }
    }
    const exactPhrase=exactSymbols.toLowerCase();
    for(const item of items){
      if(!enabled(item))continue;
      const title=normalize(item.name),names=tokenSet(item.name);
      if(item.conversion){
        const from=key(item.conversion.from[0]),to=key(item.conversion.to[0]);
        const candidate=normalize(from+' to '+to);
        const exactPair=exactSymbols===tokens(from+' to '+to).join(' ');
        if(exactPhrase===candidate){
          if(exactPair||from.toLowerCase()!==to.toLowerCase()){
            add(item,exactPair?168:72,exactPair?'Matches the unit symbols and conversion direction.':'Matches the unit names. Check capital letters in the symbols.');
          }
        }
        continue;
      }
      if(phrase===title){add(item,160,'Matches the tool name.');continue;}
      if(!important.length)continue;
      const sub=tokenSet(item.subcategory);
      const help=tokenSet(item.help);
      let matched=0,score=0;
      for(const word of important){
        if(names.has(word)){score+=14;matched++;}
        else if(aliases[word]&&[...tokenSet(aliases[word])].some(alias=>names.has(alias))){score+=8;matched++;}
        else if(sub.has(word)){score+=4;matched++;}
        else if(help.has(word)){score+=2;matched++;}
      }
      const coverage=matched/important.length;
      if(score>=14&&coverage>=.5){
        add(item,45+score+coverage*7+(item.href?2:0),'Matches words in your request.');
      }
    }
    return [...scores.values()].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,limit);
  }
  return {findTools};
})();
if(typeof module!=='undefined')module.exports=toolDiscovery;
