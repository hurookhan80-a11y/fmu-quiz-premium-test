const $=id=>document.getElementById(id);
let BANK=[], MANIFEST=null, quiz=[], idx=0, answers={}, flags=new Set(), struck={}, confidence={}, mode='learn', timer=null, seconds=0, timerHidden=false;
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
let seen=store.get('fmuPremiumSeen',{}), bookmarks=new Set(store.get('fmuPremiumBookmarks',[]));
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function paperList(q){return q.papers&&q.papers.length?q.papers:['Other / Unlabeled']}
function chapterLabel(q){return q.chapter_title?`Chapter ${q.chapter||''}: ${q.chapter_title}`:(q.chapter?`Chapter ${q.chapter}`:'Chapter not confirmed yet')}
function matches(q){
  const term=$('searchInput').value.trim().toLowerCase(), subject=$('subjectSelect').value, paper=$('paperSelect').value, status=$('statusSelect').value;
  if(subject&&q.subject!==subject)return false;
  if(paper&&!paperList(q).includes(paper))return false;
  if(status==='unseen'&&seen[q.id])return false;
  if(status==='wrong'&&seen[q.id]!=='wrong')return false;
  if(status==='bookmarked'&&!bookmarks.has(q.id))return false;
  if(!term)return true;
  return [q.q,q.subject,q.paper,q.source,q.chapter_title,q.chapter_book,...(q.options||[])].join(' ').toLowerCase().includes(term);
}
function filtered(){return BANK.filter(matches)}
function renderFilters(){
  $('totalStat').textContent=MANIFEST.total.toLocaleString(); $('paperStat').textContent=MANIFEST.papers; $('subjectStat').textContent=Object.keys(MANIFEST.subjects).length;
  Object.keys(MANIFEST.subjects).sort().forEach(s=>{const o=document.createElement('option');o.value=s;o.textContent=`${s} (${MANIFEST.subjects[s]})`;$('subjectSelect').appendChild(o)});
  MANIFEST.paperGroups.forEach(g=>{const og=document.createElement('optgroup');og.label=g.batch;g.papers.forEach(p=>{const o=document.createElement('option');o.value=p;o.textContent=p;og.appendChild(o)});$('paperSelect').appendChild(og)});
  $('paperGroups').innerHTML=MANIFEST.paperGroups.map(g=>`<div class="paper-group"><h3>${esc(g.batch)} Papers</h3><div class="paper-list">${g.papers.map(p=>`<button type="button" data-paper="${esc(p)}">${esc(p)}</button>`).join('')}</div></div>`).join('');
  document.querySelectorAll('[data-paper]').forEach(b=>b.onclick=()=>{$('paperSelect').value=b.dataset.paper;updateMatch();startQuiz()});
  updateMatch(); renderProgress();
}
function updateMatch(){$('matchLine').textContent=`${filtered().length.toLocaleString()} questions match the current filters.`}
function startQuiz(custom){
  mode=$('modeSelect').value; const list=custom||filtered(); const count=$('countSelect').value;
  quiz=(count==='all'?list:list.slice(0,Number(count))).slice(); idx=0; answers={}; flags=new Set(); struck={}; confidence={}; seconds=0;
  if(!quiz.length){alert('No questions match these filters.');return}
  $('quizCard').classList.remove('hidden'); $('resultCard').classList.add('hidden'); startTimer(); renderQuestion(); $('quizCard').scrollIntoView({behavior:'smooth'});
  store.set('fmuPremiumResume',{ids:quiz.map(q=>q.id),mode,idx,answers});
}
function startTimer(){clearInterval(timer);timer=setInterval(()=>{seconds++;$('timer').textContent=timerHidden?'Timer hidden':`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`},1000)}
function renderNavigator(){$('navigator').innerHTML=quiz.map((q,i)=>`<button type="button" class="${i===idx?'current':''} ${answers[q.id]!==undefined?'answered':''} ${flags.has(q.id)?'flagged':''}" data-i="${i}">${i+1}</button>`).join('');document.querySelectorAll('#navigator button').forEach(b=>b.onclick=()=>{idx=Number(b.dataset.i);renderQuestion()})}
function explanationHtml(q){
  const correct=q.answer; let h=`<h3>Explanation</h3><p><span class="badge">Correct option</span> <strong>${String.fromCharCode(65+correct)}. ${esc(q.options[correct])}</strong></p>`;
  h+=`<div class="why"><strong>Why correct:</strong> ${esc(q.explanation||'Not confirmed')}<br><span class="badge">${q.explanation?'Existing explanation':'Not confirmed'}</span> ${q.source?`<span class="muted">Source: ${esc(q.source)}</span>`:''}</div>`;
  q.options.forEach((opt,i)=>{if(i!==correct)h+=`<div class="why"><strong>Why ${String.fromCharCode(65+i)} is wrong:</strong> Not confirmed<br><span class="badge">Not confirmed</span> <span class="muted">A verified reason for this option is not available in the current bank.</span></div>`});
  return h;
}
function renderQuestion(){
  const q=quiz[idx]; if(!q)return; renderNavigator();
  $('progressBar').style.width=`${((idx+1)/quiz.length)*100}%`;
  $('quizTitle').textContent=mode==='learn'?'Learn Mode':'Exam Mode';
  $('quizMeta').textContent=`Question ${idx+1} of ${quiz.length}`;
  $('questionMeta').textContent=`${q.subject||''} · ${chapterLabel(q)} · ${paperList(q).join(' · ')}`;
  $('questionText').textContent=q.q;
  $('options').innerHTML=q.options.map((opt,i)=>`<button type="button" class="option ${answers[q.id]===i?'selected':''} ${struck[q.id]?.includes(i)?'struck':''}" data-i="${i}"><span class="letter">${String.fromCharCode(65+i)}.</span><span>${esc(opt)}</span></button>`).join('');
  document.querySelectorAll('.option').forEach(b=>{b.onclick=()=>{answers[q.id]=Number(b.dataset.i);renderQuestion()};b.ondblclick=()=>{struck[q.id]=struck[q.id]||[];const i=Number(b.dataset.i);struck[q.id]=struck[q.id].includes(i)?struck[q.id].filter(x=>x!==i):[...struck[q.id],i];renderQuestion()}});
  document.querySelectorAll('[data-conf]').forEach(b=>{b.classList.toggle('on',confidence[q.id]===b.dataset.conf);b.onclick=()=>{confidence[q.id]=b.dataset.conf;renderQuestion()}});
  $('flagBtn').textContent=flags.has(q.id)?'Unflag':'Flag'; $('bookmarkBtn').textContent=bookmarks.has(q.id)?'Remove Bookmark':'Bookmark';
  const ex=$('explanation'); ex.classList.add('hidden'); ex.innerHTML='';
  if(mode==='learn'&&answers[q.id]!==undefined&&q._checked){showExplanation()}
  store.set('fmuPremiumResume',{ids:quiz.map(x=>x.id),mode,idx,answers});
}
function showExplanation(){
  const q=quiz[idx]; const ex=$('explanation'); ex.innerHTML=explanationHtml(q); ex.classList.remove('hidden');
  document.querySelectorAll('.option').forEach(b=>{const i=Number(b.dataset.i);b.classList.toggle('correct',i===q.answer);b.classList.toggle('wrong',i===answers[q.id]&&i!==q.answer)});
}
function checkAnswer(){
  const q=quiz[idx]; if(answers[q.id]===undefined){alert('Choose an option first.');return}
  q._checked=true; seen[q.id]=answers[q.id]===q.answer?'correct':'wrong'; store.set('fmuPremiumSeen',seen);
  if(mode==='learn')showExplanation(); else renderQuestion(); renderProgress();
}
function finishQuiz(){
  clearInterval(timer); const answered=quiz.filter(q=>answers[q.id]!==undefined); const correct=quiz.filter(q=>answers[q.id]===q.answer).length;
  quiz.forEach(q=>{if(answers[q.id]!==undefined)seen[q.id]=answers[q.id]===q.answer?'correct':'wrong'}); store.set('fmuPremiumSeen',seen);
  const unanswered=quiz.length-answered.length, flagged=flags.size;
  $('resultCard').innerHTML=`<h2>Result</h2><p><strong>${correct}</strong> correct out of <strong>${quiz.length}</strong>. Answered: ${answered.length}. Unanswered: ${unanswered}. Flagged: ${flagged}.</p><p class="muted">Review the questions below. Correct answers and explanations are shown now.</p>`+quiz.map((q,i)=>`<div class="why"><strong>${i+1}. ${esc(q.q)}</strong><br>Your answer: ${answers[q.id]===undefined?'Not answered':esc(q.options[answers[q.id]])}<br>Correct answer: ${esc(q.options[q.answer])}<br>${esc(q.explanation||'Not confirmed')}</div>`).join('');
  $('resultCard').classList.remove('hidden'); $('resultCard').scrollIntoView({behavior:'smooth'}); renderProgress();
}
function renderProgress(){
  const vals=Object.values(seen), correct=vals.filter(v=>v==='correct').length, wrong=vals.filter(v=>v==='wrong').length;
  $('progressBox').innerHTML=`<div><strong>${vals.length}</strong><br>Attempted</div><div><strong>${correct}</strong><br>Correct</div><div><strong>${wrong}</strong><br>Wrong</div><div><strong>${bookmarks.size}</strong><br>Bookmarked</div>`;
}
async function init(){
  [MANIFEST,BANK]=await Promise.all([fetch('data/manifest.json').then(r=>r.json()),fetch('data/questions.json').then(r=>r.json())]);
  renderFilters();
  ['searchInput','subjectSelect','paperSelect','statusSelect'].forEach(id=>$(id).addEventListener('input',updateMatch));
  $('startBtn').onclick=()=>startQuiz(); $('checkBtn').onclick=checkAnswer; $('finishBtn').onclick=finishQuiz;
  $('nextBtn').onclick=()=>{if(idx<quiz.length-1){idx++;renderQuestion()}}; $('prevBtn').onclick=()=>{if(idx>0){idx--;renderQuestion()}};
  $('flagBtn').onclick=()=>{const q=quiz[idx];flags.has(q.id)?flags.delete(q.id):flags.add(q.id);renderQuestion()};
  $('bookmarkBtn').onclick=()=>{const q=quiz[idx];bookmarks.has(q.id)?bookmarks.delete(q.id):bookmarks.add(q.id);store.set('fmuPremiumBookmarks',[...bookmarks]);renderQuestion();renderProgress();updateMatch()};
  $('hideTimerBtn').onclick=()=>{timerHidden=!timerHidden;$('hideTimerBtn').textContent=timerHidden?'Show Timer':'Hide Timer'};
  $('mistakesBtn').onclick=()=>{const list=BANK.filter(q=>seen[q.id]==='wrong');if(!list.length){alert('No mistakes saved yet.');return}startQuiz(list)};
  $('continueBtn').onclick=()=>{const r=store.get('fmuPremiumResume',null);if(!r||!r.ids?.length){alert('No saved quiz found.');return}mode=r.mode||'learn';$('modeSelect').value=mode;quiz=r.ids.map(id=>BANK.find(q=>q.id===id)).filter(Boolean);idx=Math.min(r.idx||0,quiz.length-1);answers=r.answers||{};$('quizCard').classList.remove('hidden');startTimer();renderQuestion()};
  $('themeBtn').onclick=()=>{document.body.classList.toggle('dark');$('themeBtn').textContent=document.body.classList.contains('dark')?'Light':'Dark'};
  let big=false;$('textBtn').onclick=()=>{big=!big;document.documentElement.style.setProperty('--fs',big?'20px':'18px')};
}
init().catch(e=>{document.body.insertAdjacentHTML('beforeend',`<p style="padding:20px">Could not load the question bank. ${esc(e.message)}</p>`)});
