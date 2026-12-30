/* Live interview practice coach.
   COACH_URL is the Google Apps Script web app link (it ends in /exec). It is safe to be public.
   While it is empty, the page keeps showing the sample conversation in index.html.
   The Claude key is kept in Apps Script. Never put it in this file. */
const COACH_URL='https://script.google.com/macros/s/AKfycbwteRaindjwe1dNdRoPrm6U6-xQ8xifIMr1tXJ7M3D9Sm-Yt4idQgpwzPNtD34U3OQkEg/exec';

const coachQuestions={
 both:[
  'Tell us about yourself.',
  'Why are you interested in this course?',
  'What do you know about this course?',
  'Tell us about an activity or project that shows your interest in this course.',
  'What are your strengths? Give an example.',
  'What is one thing you want to improve about yourself?',
  'Tell us about a challenge you faced. What did you do?',
  'Tell us about a time you worked in a team. What was your role?',
  'What do you hope to do after you finish this course?',
  'Why should we offer you a place?'
 ],
 poly:['Why did you choose this polytechnic?','Which school subjects do you enjoy, and how do they link to this course?'],
 ite:['Why did you choose ITE for this course?','Tell us about something you made, fixed or did with your hands.']
};
const coachErrors={
 off:'The coach is switched off right now. Please try again another day.',
 limit:'The coach has reached its limit for today. Please come back tomorrow.',
 setup:'The coach is not working right now. Please tell your teacher.',
 declined:'The coach could not reply to that. Try writing your answer in a different way.',
 input:'Please type an answer first.',
 offline:'The coach could not be reached. It may not work on school Wi-Fi. Your answer is still in the box. Copy it and try again at home.',
 busy:'The coach is busy. Your answer is still in the box. Wait a few seconds, then press Send again.'
};
// Sent with every question. In live tests without it, the clearer version sometimes added details the student never gave.
// Apps Script keeps the first 300 characters of the question, so keep this short.
const coachRule=' (Coach: better_version only tidies the student\'s words. Every detail must come from the answer. Add no new action, feeling, reason or lesson. Put a [gap] saying what to add, not a guess.)';
const coachMaxTries=5;
let coachState=null;

const coachEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function coachHasPrivateDetails(text){return /\b[STFGM]\d{7}[A-Z]\b/i.test(text)||/(?:\+?65[ -]?)?\b[3689]\d{3}[ -]?\d{4}\b/.test(text)||/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text);}
function coachQuestionList(route){return [...coachQuestions.both.slice(0,3),...coachQuestions[route],...coachQuestions.both.slice(3)];}

function coachFeedbackHTML(r){
 if(r.status==='wellbeing')return `<p><b>Thank you for telling me. You do not have to deal with this alone.</b></p><p>I am an AI, so I cannot give you the help you deserve. Please talk to a teacher, your school counsellor or an adult you trust today.</p><p>You can call these free helplines at any time, day or night:</p><ul><li><a href="tel:1771">National mindline: 1771</a></li><li><a href="tel:1767">Samaritans of Singapore (SOS): 1767</a></li></ul><p>If you are in danger now, call <a href="tel:999">999</a>.</p>`;
 if(r.status==='off_topic')return `<p>${coachEsc(r.improve)}</p>`;
 const mark={yes:['✓','Yes'],partly:['~','Partly'],not_yet:['○','Not yet']};
 const checks=[['Answers the question',r.answers_question],['Gives an example or detail',r.gives_detail],['Clear to follow',r.is_clear]];
 return (r.status==='feedback'?`<ul class="coach-checks">${checks.map(([label,v])=>{const [icon,word]=mark[v]||mark.partly;return `<li class="coach-${coachEsc(v)}"><span aria-hidden="true">${icon}</span>${label}: <b>${word}</b></li>`;}).join('')}</ul>`:'')
  +`<h3>${r.status==='help'?'You can do this':'What works'}</h3><p>${coachEsc(r.good)}</p><h3>${r.status==='help'?'What the question means':'Make it better'}</h3><p>${coachEsc(r.improve)}</p>`
  +(r.better_version?`<h3>${r.status==='help'?'Start like this':'A clearer version'}</h3><blockquote>${coachEsc(r.better_version).replace(/\n/g,'<br>').replace(/\[[^\]]+\]/g,m=>`<mark>${m}</mark>`)}</blockquote><p class="interview-chat-hint">Fill in any [gaps] with your own true details. Then say it in your own words.</p>`:'');
}

async function coachAsk(payload){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),40000);
 try{
  // Plain text keeps this a "simple" request, which Apps Script web apps can answer from another site.
  const res=await fetch(COACH_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),credentials:'omit',redirect:'follow',signal:abort.signal});
  return await res.json();
 }catch{return {ok:false,error:'offline'};}finally{clearTimeout(timer);}
}

function initCoach(){
 const box=document.getElementById('interview-preview');
 if(!COACH_URL||!box)return;
 const layout=box.parentElement;layout.classList.add('coach-live');layout.prepend(box);box.removeAttribute('aria-describedby');
 const link=document.querySelector('.interview-intro .quiet-link');if(link)link.textContent='Practise with the AI coach ↓';
 box.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='coach-start')coachStart(e.target);else if(e.target.id==='coach-form')coachSend();});
 box.addEventListener('click',e=>{const action=e.target.closest('[data-coach]')?.dataset.coach;if(action==='next')coachNext();if(action==='follow')coachFollow();if(action==='finish')coachFinish();if(action==='copy')coachCopy();if(action==='restart')coachWelcome();});
 box.addEventListener('change',e=>{if(e.target.id==='coach-question')coachJump(Number(e.target.value));});
 coachWelcome();
}
function coachFrame(body){
 document.getElementById('interview-preview').innerHTML=`<div class="interview-chat-header"><span class="interview-coach-icon" aria-hidden="true">✧</span><div><h2 id="interview-chat-heading" tabindex="-1">Interview practice coach</h2><p>You are chatting with an AI, not a person. It can make mistakes.</p></div></div>${body}<p class="interview-chat-boundary">Do not type your full name, NRIC number, phone number, email or address. Your answers are sent to an AI service (Claude) to write the feedback. This website does not save them.</p>`;
}
function coachWelcome(){
 const old=coachState||{};coachState=null;
 coachFrame(`<form id="coach-start" class="coach-start"><p>Practise common EAE interview questions. After each answer, the coach tells you what works and how to make it better.</p>
 <fieldset><legend>1. Which interview is it for?</legend><label><input type="radio" name="route" value="poly" required ${old.route==='poly'?'checked':''}> Polytechnic</label><label><input type="radio" name="route" value="ite" ${old.route==='ite'?'checked':''}> ITE</label></fieldset>
 <label class="coach-field">2. Which course?<input name="course" maxlength="100" required autocomplete="off" placeholder="For example: Nursing" value="${coachEsc(old.course)}"></label>
 <button class="button primary">Start practice →</button></form>`);
}
function coachStart(form){
 const f=new FormData(form),route=f.get('route')==='ite'?'ite':'poly';
 coachState={route,course:f.get('course').trim(),questions:coachQuestionList(route),index:0,question:'',tries:[],followUp:'',record:[],busy:false};
 coachFrame(`<div class="coach-pick"><label for="coach-question">Question</label><select id="coach-question">${coachState.questions.map((q,i)=>`<option value="${i}">${i+1}. ${coachEsc(q)}</option>`).join('')}</select></div>
 <div id="coach-log" class="interview-conversation" role="log" aria-live="polite" tabindex="0" aria-label="Practice conversation"></div>
 <div id="coach-actions" class="coach-actions"></div>
 <form id="coach-form" class="interview-chat-composer"><label for="coach-answer">Your answer</label><textarea id="coach-answer" rows="4" maxlength="1500" placeholder="Type what you would say. If you are stuck, type: I don't know"></textarea><p id="coach-error" class="coach-error" role="alert"></p><button class="button primary" id="coach-send">Send answer →</button></form>`);
 coachAskQuestion(coachState.questions[0]);
}
function coachBubble(who,html){
 const log=document.getElementById('coach-log'),el=document.createElement('article');
 el.className='interview-bubble '+who;el.innerHTML=`<p class="interview-speaker">${who==='coach'?'AI COACH':'YOU'}</p>${html}`;
 log.append(el);
 // Phones scroll the whole page; larger screens scroll inside the chat window.
 if(getComputedStyle(log).overflowY==='visible')el.scrollIntoView({block:who==='coach'?'start':'nearest',behavior:'smooth'});
 else log.scrollTo({top:who==='coach'?el.offsetTop-log.offsetTop-12:log.scrollHeight,behavior:'smooth'});
 return el;
}
function coachActions(){
 const s=coachState,last=s.index>=s.questions.length-1,b=(a,t)=>`<button type="button" class="button outline" data-coach="${a}">${t}</button>`;
 document.getElementById('coach-actions').innerHTML=(s.followUp?b('follow','Try a follow-up question'):'')+(last?'':b('next','Next question →'))+(s.record.length?b('finish','Finish and see my answers'):'');
}
function coachAskQuestion(question,isFollowUp){
 const s=coachState;s.question=question;s.tries=[];s.followUp='';
 document.getElementById('coach-error').textContent='';
 coachBubble('coach',`<p><b>${coachEsc(question)}</b></p>${isFollowUp?'<p class="interview-chat-hint">Interviewers often ask more about what you said.</p>':''}`);
 coachActions();
}
function coachJump(i){if(coachState.busy||!coachState.questions[i]){document.getElementById('coach-question').value=coachState.index;return;}coachState.index=i;document.getElementById('coach-question').value=i;coachAskQuestion(coachState.questions[i]);}
function coachNext(){coachJump(coachState.index+1);document.getElementById('coach-answer').focus({preventScroll:true});}
function coachFollow(){if(coachState.busy||!coachState.followUp)return;coachAskQuestion(coachState.followUp,true);document.getElementById('coach-answer').focus({preventScroll:true});}
async function coachSend(){
 const s=coachState,field=document.getElementById('coach-answer'),error=document.getElementById('coach-error'),send=document.getElementById('coach-send'),answer=field.value.trim();
 if(s.busy)return;error.textContent='';
 if(!answer){error.textContent=coachErrors.input;return;}
 if(coachHasPrivateDetails(answer)){error.textContent='Please take out any NRIC number, phone number or email address. Then press Send again.';return;}
 if(s.tries.length>=coachMaxTries){error.textContent='Well done for trying this question so many times! Move on to the next one now.';return;}
 s.busy=true;send.disabled=true;document.getElementById('coach-actions').innerHTML='';
 const mine=coachBubble('student',`<p>${coachEsc(answer).replace(/\n/g,'<br>')}</p>`),wait=coachBubble('coach','<p class="coach-wait">Reading your answer…</p>');
 field.value='';
 const r=await coachAsk({route:s.route,course:s.course,question:s.question.slice(0,300-coachRule.length)+coachRule,attempts:s.tries,answer});
 if(coachState!==s)return;
 wait.remove();s.busy=false;send.disabled=false;
 if(!r||!r.ok){mine.remove();field.value=answer;error.textContent=coachErrors[r?.error]||coachErrors.busy;
  coachActions();return;}
 coachBubble('coach',coachFeedbackHTML(r));
 if(r.status==='feedback'){
  s.tries.push(answer);s.followUp=r.follow_up||'';
  const entry={question:s.question,answer,better:r.better_version},at=s.record.findIndex(x=>x.question===s.question);
  if(at<0)s.record.push(entry);else s.record[at]=entry;
  field.placeholder='Want to improve it? Type your new answer here.';
 }
 coachActions();
}
function coachFinish(){
 const s=coachState;if(s.busy)return;
 coachFrame(`<div class="coach-summary"><h3>Well done! You practised ${s.record.length} question${s.record.length===1?'':'s'}.</h3><p>Copy your answers before you close this page. Then practise saying them aloud with a friend or teacher.</p><div class="coach-actions"><button type="button" class="button primary" data-coach="copy">Copy my answers</button><button type="button" class="button outline" data-coach="restart">Practise again</button></div><p id="coach-copied" role="status"></p>${s.record.map(x=>`<article><h3>${coachEsc(x.question)}</h3><p><b>Your last answer:</b> ${coachEsc(x.answer)}</p>${x.better?`<p><b>A clearer version:</b> ${coachEsc(x.better)}</p>`:''}</article>`).join('')}</div>`);
 document.getElementById('interview-chat-heading').focus({preventScroll:true});
 document.getElementById('interview-preview').scrollIntoView({block:'start'});
}
async function coachCopy(){
 const s=coachState,text=`EAE interview practice: ${s.course}\n\n`+s.record.map(x=>`Question: ${x.question}\nMy answer: ${x.answer}${x.better?`\nA clearer version: ${x.better}`:''}`).join('\n\n');
 let note='Copied! Paste it into a document or notes app.';
 try{await navigator.clipboard.writeText(text);}catch{note='Copying did not work. Select the text below and copy it yourself.';}
 document.getElementById('coach-copied').textContent=note;
}
if(typeof document!=='undefined')initCoach();
