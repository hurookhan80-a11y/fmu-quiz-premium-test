const fs=require('fs');
const manifest=JSON.parse(fs.readFileSync('data/manifest.json','utf8'));
const bank=JSON.parse(fs.readFileSync('data/questions.json','utf8'));
const html=fs.readFileSync('index.html','utf8')+fs.readFileSync('app.js','utf8')+fs.readFileSync('styles.css','utf8');
function assert(cond,msg){if(!cond){console.error('FAIL:',msg);process.exit(1)}}
assert(manifest.total===3113,'total must be 3113');
assert(manifest.past===2933,'past must be 2933');
assert(manifest.practice===180,'practice must be 180');
assert(manifest.papers===37,'papers must be 37');
assert(bank.length===3113,'bank length must be 3113');
assert(!/[\u0600-\u06FF]/.test(html),'Urdu/Arabic script found in website files');
assert(bank.every(q=>q.q&&Array.isArray(q.options)&&Number.isInteger(q.answer)),'every question needs text, options, and answer');
console.log('PASS',manifest.total,manifest.papers);
