function parseLocalizedNumber(input) {
  const normal=String(input).trim().replace(/[٠-٩۰-۹]/g,character=>{
    const code=character.charCodeAt(0);
    return String(code-(code>=0x6f0?0x6f0:0x660));
  }).replaceAll('٫','.').replaceAll('٬',',');
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$|^\.\d+$/.test(normal))return NaN;
  return Number(normal.replaceAll(',',''));
}
if(typeof module!=='undefined')module.exports=parseLocalizedNumber;
