(() => {
  'use strict';
  const root = document.querySelector('#topic-quiz');
  const topicFilter = document.querySelector('#vocab-topic');
  const entries = window.DD_VOCAB_ENTRIES;
  const sentences = window.TOPIC_SENTENCES;
  const storeKey = 'deutsch-daily-topic-quiz-v1';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = v => v.trim().toLocaleLowerCase('de').replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[.,!?;:„“”"'’]/g,'').replace(/\s+/g,' ');
  const shuffled = items => { const out = [...items]; for (let i=out.length-1; i>0; i--) { const j=Math.floor(Math.random()*(i+1)); [out[i],out[j]]=[out[j],out[i]]; } return out; };
  let saved = [];
  try { const data=JSON.parse(localStorage.getItem(storeKey) || '[]'); if (Array.isArray(data)) saved=data; } catch {}
  let quiz = null;
  const options = [...topicFilter.options].map(o => ({value:o.value, label:o.value === 'All' ? 'All topics' : o.value}));
  function sentencePool(topic) {
    const groups = topic === 'All' ? Object.values(sentences) : [sentences[topic] || []];
    const seen = new Set();
    return groups.flat().filter(p => { const key=norm(p[0]); if (seen.has(key)) return false; seen.add(key); return true; }).map(p => ({prompt:p[0], answers:p.slice(1), display:p[1], german:p[1], type:'sentence'}));
  }
  function wordPool(topic, mode) {
    return entries.filter(e => topic === 'All' || e.topics.includes(topic)).map(e => mode === 'words-de-en'
      ? {prompt:e.german, answers:e.english.split(/\s*\/\s*/), display:e.english, german:e.german, type:'words-de-en'}
      : {prompt:e.english, answers:[e.german], display:e.german, german:e.german, type:mode});
  }
  function pool(topic,mode) { return mode === 'sentences' ? sentencePool(topic) : wordPool(topic,mode); }
  function history() {
    if (!saved.length) return '<p class="muted small">Your completed topic quizzes will appear here on this device.</p>';
    return `<div class="topic-history"><h3>Recent topic practice</h3>${saved.slice(0,5).map(s => `<p>${esc(s.topic === 'All' ? 'All topics' : s.topic)} · ${esc(s.label)} · ${Number(s.correct)}/${Number(s.total)} · ${esc(s.date)}</p>`).join('')}</div>`;
  }
  function setup() {
    const selected = topicFilter.value;
    root.innerHTML = `<form id="topic-setup" class="topic-form"><div class="topic-controls"><label>Topic<select name="topic">${options.map(o => `<option value="${esc(o.value)}" ${o.value===selected?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label><label>Exercise<select name="mode"><option value="sentences">English → German sentences</option><option value="words-en-de">English → German words</option><option value="words-de-en">German → English words</option><option value="choice">Choose the German word</option></select></label><label>Questions<select name="size"><option value="10">Up to 10</option><option value="20">Up to 20</option><option value="50">Up to 50</option><option value="all">All available</option></select></label></div><p class="muted small" id="topic-available" role="status"></p><div class="actions"><button class="btn primary" type="submit">Start quiz</button></div></form>${history()}`;
    const form=root.querySelector('form');
    function availability() { const n=pool(form.topic.value,form.mode.value).length; root.querySelector('#topic-available').textContent = n ? `${n} distinct ${form.mode.value==='sentences'?'sentences':'words'} available. If fewer than requested, you will see all available.` : 'No sentences are available for this topic yet. Choose a word exercise or another topic.'; form.querySelector('[type=submit]').disabled=!n; }
    form.addEventListener('change',availability); availability();
    form.addEventListener('submit', event => { event.preventDefault(); const candidates=shuffled(pool(form.topic.value,form.mode.value)); const size=form.size.value === 'all' ? candidates.length : Number(form.size.value); const questions=candidates.slice(0,size); if (!questions.length) return; quiz={topic:form.topic.value,mode:form.mode.value,label:form.mode.selectedOptions[0].textContent,questions,index:0,correct:0,feedback:null,hard:[]}; question(); });
  }
  function question() {
    quiz.feedbacks = quiz.questions.map(() => null);
    quiz.hard = [];
    const cards = quiz.questions.map((q,index) => {
      let input = `<label for="topic-answer-${index}">Your answer</label><input id="topic-answer-${index}" autocomplete="off" lang="${q.type==='words-de-en'?'en':'de'}">`;
      if (quiz.mode === 'choice') {
        if (!q.choices) { const others=shuffled(entries.filter(e => norm(e.german)!==norm(q.german)).map(e => e.german)); q.choices=shuffled([q.german,...[...new Set(others)].slice(0,3)]); }
        input=`<fieldset class="topic-choices"><legend>Choose the German translation</legend>${q.choices.map(choice=>`<label><input type="radio" name="choice-${index}" value="${esc(choice)}"> <span lang="de">${esc(choice)}</span></label>`).join('')}</fieldset>`;
      }
      return `<article class="topic-question" data-question="${index}"><h3>Question ${index+1}</h3><p class="muted small">${q.type==='words-de-en'?'Translate into English':'Translate into German'}</p><p class="topic-prompt" ${q.type==='words-de-en'?'lang="de"':''}>${esc(q.prompt)}</p><div class="topic-answer-fields">${input}</div><div class="actions"><button type="button" class="btn primary" data-quiz="check" data-index="${index}">Check answer</button><button type="button" class="btn" data-quiz="reveal" data-index="${index}">Show answer</button></div><div class="topic-feedback" aria-live="polite"></div></article>`;
    }).join('');
    root.innerHTML=`<div class="topic-session"><div class="spread"><strong id="topic-progress-label">0 of ${quiz.questions.length} checked</strong><button class="btn link" type="button" data-quiz="quit">End quiz</button></div><progress max="${quiz.questions.length}" value="0" aria-label="Topic quiz progress"></progress><p class="muted small">${esc(quiz.topic==='All'?'All topics':quiz.topic)} · ${esc(quiz.label)}. Answer in any order.</p><div class="topic-questions">${cards}</div><div class="actions"><button class="btn" type="button" data-quiz="check-all">Check all answered</button><button class="btn primary" type="button" data-quiz="finish" disabled>See results</button></div><p class="muted small" id="topic-finish-hint" role="status">Check or reveal each answer to see your results.</p></div>`;
    root.querySelector('[data-quiz=quit]').addEventListener('click', () => {quiz=null;setup();});
    root.querySelector('[data-quiz=finish]').addEventListener('click', finish);
    root.querySelector('[data-quiz=check-all]').addEventListener('click', () => {
      quiz.questions.forEach((_,i) => { if (!quiz.feedbacks[i]) check(i); });
    });
    root.querySelectorAll('[data-quiz=check]').forEach(button => button.addEventListener('click', () => check(Number(button.dataset.index))));
    root.querySelectorAll('[data-quiz=reveal]').forEach(button => button.addEventListener('click', () => feedback(Number(button.dataset.index), '', true)));
  }
  function check(index) {
    const card=root.querySelector(`[data-question="${index}"]`);
    const input=quiz.mode==='choice' ? card.querySelector('input[type=radio]:checked') : card.querySelector(`#topic-answer-${index}`);
    const value=input?.value || '';
    if (value.trim()) feedback(index,value,false);
  }
  function updateProgress() {
    const done=quiz.feedbacks.filter(Boolean).length;
    root.querySelector('#topic-progress-label').textContent=`${done} of ${quiz.questions.length} checked`;
    root.querySelector('progress').value=done;
    root.querySelector('[data-quiz=finish]').disabled=done!==quiz.questions.length;
    root.querySelector('#topic-finish-hint').textContent=done===quiz.questions.length?'All questions checked. You can now see your results.':`${quiz.questions.length-done} question(s) still need checking or revealing.`;
  }
  function feedback(index,value,revealed) {
    if (quiz.feedbacks[index]) return;
    const q=quiz.questions[index];
    const correct=!revealed && q.answers.some(a=>norm(a)===norm(value));
    quiz.feedbacks[index]={correct,revealed,accepted:false};
    const card=root.querySelector(`[data-question="${index}"]`);
    card.querySelectorAll('input, [data-quiz=check], [data-quiz=reveal]').forEach(element => element.disabled=true);
    const target=card.querySelector('.topic-feedback');
    target.innerHTML=`<div class="topic-result"><strong>${correct?'Correct!':revealed?'Model answer':'Compare your answer'}</strong>${value?`<p>Your answer: ${esc(value)}</p>`:''}<p>Model answer: <strong ${q.type==='words-de-en'?'':'lang="de"'}>${esc(q.display)}</strong></p>${!correct&&!revealed?'<p class="muted small">Other translations may be correct. If yours is valid, mark it correct.</p><button type="button" class="btn" data-quiz="accept">My answer is also correct</button>':''}<div class="actions"><button type="button" class="btn" data-quiz="audio">🔊 Listen to German</button><button type="button" class="btn" data-quiz="hard">Mark hard for retry</button></div></div>`;
    target.querySelector('[data-quiz=audio]').addEventListener('click',()=>window.DD_SPEECH.play(q.german,{rate:.9,voice:''}, text=>target.insertAdjacentText('beforeend',text)));
    target.querySelector('[data-quiz=accept]')?.addEventListener('click', event=>{quiz.feedbacks[index].accepted=true;event.target.disabled=true;event.target.textContent='Marked correct';});
    target.querySelector('[data-quiz=hard]').addEventListener('click', event=>{if(!quiz.hard.includes(q))quiz.hard.push(q);event.target.disabled=true;event.target.textContent='Added to retry';});
    updateProgress();
  }
  function finish() {
    if (quiz.feedbacks.some(item=>!item)) return;
    const result={topic:quiz.topic,label:quiz.label,correct:quiz.feedbacks.filter(item=>item.correct||item.accepted).length,total:quiz.questions.length,date:new Date().toLocaleDateString(),hard:quiz.hard.length};
    saved.unshift(result); saved=saved.slice(0,30); try{localStorage.setItem(storeKey,JSON.stringify(saved));}catch{}
    root.innerHTML=`<div class="topic-result"><h3>Quiz complete</h3><p><strong>${result.correct} of ${result.total}</strong> marked correct.</p><p class="muted small">${result.hard} marked hard for retry. Results are saved in this browser.</p><div class="actions">${result.hard?'<button class="btn primary" data-quiz="retry">Retry hard questions</button>':''}<button class="btn" data-quiz="restart">Choose another quiz</button></div></div>`;
    root.querySelector('[data-quiz=retry]')?.addEventListener('click',()=>{quiz={...quiz,questions:shuffled(quiz.hard),index:0,correct:0,hard:[],feedback:null};question();});
    root.querySelector('[data-quiz=restart]').addEventListener('click',()=>{quiz=null;setup();});
  }
  topicFilter.addEventListener('change',()=>{if(!quiz)setup();});
  setup();
})();
