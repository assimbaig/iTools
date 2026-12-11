const assert=require('node:assert/strict');
const fs=require('node:fs');
const {activeSponsor}=require('./sponsors');
const campaign={name:'Sample supplier',description:'Equipment for estimate planning',url:'https://example.org/example',
  start:'2026-12-11',end:'2027-01-11'};
function validate(changes={},date='2026-12-11'){
  return activeSponsor({solar:{...campaign,...changes}},'solar',date);
}
assert.equal(activeSponsor({},'solar','2026-12-11'),null);
assert.deepEqual(validate(),{name:campaign.name,description:campaign.description,url:campaign.url});
assert.equal(validate({},'2026-12-10'),null);
assert.equal(validate({},'2027-01-12'),null);
assert.ok(validate({},'2027-01-11'));
assert.equal(validate({start:'2026-02-30'}),null);
assert.equal(validate({end:'2026-11-01'}),null);
assert.equal(validate({url:'http://example.org'}),null);
assert.equal(validate({url:'https://user:secret@example.org'}),null);
assert.equal(validate({url:'javascript:void(0)'}),null);
assert.equal(validate({name:' '}),null);
assert.equal(validate({description:'a'.repeat(181)}),null);
for(const [path,zone] of [['engineering.html','engineering'],['tools/footing-estimate.html','footing'],['tools/solar-roof-fit.html','solar']]){
  const page=fs.readFileSync(path,'utf8');
  assert.ok(page.includes('data-sponsor-zone="'+zone+'" aria-label="Paid sponsorship" hidden'));
  assert.ok(!page.includes('adsbygoogle'));
}
assert.ok(fs.readFileSync('sitemap.xml','utf8').includes('<loc>https://itools.live/partnerships.html</loc>'));
assert.ok(fs.readFileSync('ads.txt','utf8').startsWith('google.com, pub-3457403490365916, DIRECT'));
console.log('Sponsor campaign windows, link validation, inactive defaults and live publisher mapping passed.');
