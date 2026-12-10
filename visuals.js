function renderToolVisual(tool, values, output) {
  const panel = document.querySelector('#visual-result');
  const [a,b,c] = values;
  function begin(title) {
    panel.hidden = false;
    panel.append(element('h3',title,'visual-title'));
  }
  function bars(title, series) {
    if (!series.every(([,value])=>Number.isFinite(value))) return;
    begin(title);
    const max = Math.max(1e-12,...series.map(([,value])=>Math.abs(value)));
    for (const [label,value] of series) {
      const row = element('div','','visual-row');
      const track = element('div','','visual-track');
      track.setAttribute('aria-hidden','true');
      const fill = element('div','','visual-fill');
      fill.style.width = Math.min(100,Math.abs(value)/max*100)+'%';
      if (value < 0) fill.style.background = '#a54e28';
      track.append(fill);
      row.append(element('span',label),track,element('strong',number(value)));
      panel.append(row);
    }
  }
  function shape(title, label, x, y, kind, note) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x<=0 || y<=0) return;
    begin(title);
    const diagram = element('figure','','visual-diagram');
    const figure = element('div','','visual-shape');
    const scale = Math.min(180/x,90/y);
    figure.style.width = Math.max(18,x*scale)+'px';
    figure.style.height = Math.max(18,y*scale)+'px';
    if (kind === 'circle') figure.style.borderRadius = '50%';
    if (kind === 'triangle') figure.style.clipPath = 'polygon(50% 0, 100% 100%, 0 100%)';
    figure.setAttribute('aria-hidden','true');
    diagram.append(figure,element('figcaption',label));
    panel.append(diagram,element('p',note,'visual-caption'));
  }
  if (tool.conversion || tool.name.endsWith('converter') && tool.category==='Unit converters') {
    begin('Conversion');
    const input = tool.conversion ? number(a)+' '+tool.conversion.from[0] : number(a)+' '+b;
    panel.append(element('div',input+' → '+output,'visual-diagram'));
    return;
  }
  if (tool.currencyPicker) {
    begin('Exchange rate');
    panel.append(element('div',output.split('\n')[0],'visual-diagram'));
    return;
  }
  if (['circular-pipe-cross-section','circular-tank-water-volume','circular-plate-mass','flow-from-pipe-velocity'].includes(tool.slug)) {
    shape('Cross-section','Diameter '+number(a)+' '+(tool.slug==='flow-from-pipe-velocity'||tool.slug==='circular-pipe-cross-section'?'mm':'m'),1,1,'circle','Circular cross-section.');
    return;
  }
  if (tool.slug==='earthwork-by-average-end-area') {
    bars('End areas (m²)',[['Start',a],['End',b]]);
    return;
  }
  if (tool.slug === 'forex-currency-converter') {
    begin('Currency conversion');
    panel.append(element('div',number(a)+' source units × '+number(b)+' → '+number(output)+' target units','visual-diagram'));
    return;
  }
  if (tool.slug === 'percentage-calculator') {
    bars('Percentage comparison',[['Whole',b],['Calculated portion',output]]);
    return;
  }
  if (tool.slug === 'gross-margin-calculator' || tool.slug === 'gross-profit-amount') {
    bars('Cost and gross profit',[['Revenue',a],['Cost',b],['Gross profit',a-b]]);
    return;
  }
  if (tool.slug === 'task-completion-percentage' || tool.slug === 'sports-win-percentage' || tool.slug === 'grade-percentage') {
    bars('Progress against total',[['Total',b],['Completed or earned',a]]);
    return;
  }
  if (['rectangle-area','rectangle-perimeter','square-metre-calculator','flooring-carton-quantity','concrete-volume-calculator','cubic-metre-calculator','rectangular-excavation','wall-surface-area'].includes(tool.slug)) {
    if (tool.slug==='flooring-carton-quantity') {
      bars('Area coverage',[['Floor area (m²)',a],['Carton coverage (m²)',Math.ceil(a*(1+c/100)/b)*b]]);
      return;
    }
    const metre = tool.category==='Construction estimates'?' m':'';
    const dimension = number(a)+metre+' × '+number(b)+metre;
    const depth = {'concrete-volume-calculator':' mm thick','cubic-metre-calculator':' m deep','rectangular-excavation':' m deep'}[tool.slug];
    shape('Plan or elevation',dimension+(depth?' · '+number(c)+depth:''),a,b,'rectangle','Diagram uses the first two dimensions. Extreme proportions are compressed for readability.');
    return;
  }
  if (['circle-area','circle-circumference','ellipse-area','triangle-area'].includes(tool.slug)) {
    if (tool.slug.startsWith('circle')) shape('Circle diagram','Radius '+number(a),1,1,'circle','Schematic shape.');
    else shape('Shape diagram',number(a)+' × '+number(b),a,b,tool.slug==='ellipse-area'?'circle':'triangle','Schematic shape based on the entered dimensions.');
    return;
  }
  if (['sum','arithmetic-mean','median','minimum','maximum','range','mode','population-standard-deviation','sample-standard-deviation','population-variance'].includes(tool.slug)) {
    const data = stats(a);
    bars('Input distribution'+(data.length>12?' · First 12 values':''),data.slice(0,12).map((value,i)=>['Value '+(i+1),value]));
    return;
  }
  if (['hex-to-rgb','rgb-to-hex','invert-hex-color','color-tint','color-shade','blend-two-colors','grayscale-from-hex'].includes(tool.slug)) {
    const color = tool.slug==='hex-to-rgb'?hex(rgb(a)):output;
    begin('Color preview');
    const swatch = element('div','','visual-diagram');
    swatch.style.backgroundColor = color;
    const caption = element('p',color,'visual-caption');
    panel.append(swatch,caption);
  }
}
