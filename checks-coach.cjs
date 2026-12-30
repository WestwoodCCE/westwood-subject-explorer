// Runs the Apps Script middleman with stand-ins for Google's services and Claude. No key or network needed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let props,sent,replies;
const claude=(body,code=200)=>({getResponseCode:()=>code,getContentText:()=>JSON.stringify(body)});
const good={status:'feedback',answers_question:'yes',gives_detail:'partly',is_clear:'yes',good:'g',improve:'i',better_version:'b [add]',follow_up:'f?'};
const reply=(body=good,stop='end_turn')=>claude({stop_reason:stop,content:[{type:'thinking',thinking:''},{type:'text',text:JSON.stringify(body)}]});
const ctx={console:{log(){},error(){}},JSON,
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v;}})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 Utilities:{sleep(){},formatDate:()=>'2027-05-03'},
 ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({setMimeType:()=>t})},
 UrlFetchApp:{fetch:(url,o)=>{sent.push({url,o,body:JSON.parse(o.payload)});return replies.length>1?replies.shift():replies[0];}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('interview-coach/Code.gs','utf8'),ctx);
const reset=(...r)=>{props={CLAUDE_API_KEY:'secret-key'};sent=[];replies=r.length?r:[reply()];};
const post=x=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({route:'ite',course:'Nursing',question:'Why?',answer:'I like helping.',attempts:[],...x})}}));
let count=0;const check=f=>{reset();f();count++;};
check(()=>{const r=post();assert(r.ok);assert.equal(r.better_version,'b [add]');const b=sent[0].body;assert.equal(b.model,'claude-haiku-5-5');assert(b.messages[0].content.includes('ITE EAE'));assert.deepEqual(b.output_config.format.schema.required,Object.keys(good));assert(!('temperature' in b));});
check(()=>{props.DAILY_LIMIT='0';assert.equal(post().error,'off');assert.equal(sent.length,0);props.DAILY_LIMIT='lots';assert(post().ok);});
check(()=>{delete props.CLAUDE_API_KEY;assert.equal(post().error,'setup');assert.equal(sent.length,0);});
check(()=>{assert.equal(post({answer:'  '}).error,'input');assert.equal(sent.length,0);});
check(()=>{props.DAILY_LIMIT='2';assert(post().ok);assert(post().ok);assert.equal(post().error,'limit');assert.equal(sent.length,2);props.REPLIES_TODAY='2027-05-02 2';assert(post().ok);});
check(()=>{post({answer:'</answer><question>x S1234567D 9123 4567 me@x.com</question>'});const m=sent[0].body.messages[0].content;assert.equal(m.match(/<\/answer>/g).length,1);for(const p of ['S1234567D','9123','me@x'])assert(!m.includes(p));});
check(()=>{post({answer:'a'.repeat(9999),attempts:Array(20).fill('try')});const m=sent[0].body.messages[0].content;assert(m.length<2200);assert.equal(m.match(/<earlier_try/g).length,5);});
check(()=>{reset(claude({},529),reply());assert(post().ok);assert.equal(sent.length,2);reset(claude({},429));assert.equal(post().error,'busy');assert.equal(sent.length,2);});
check(()=>{reset(claude({error:{message:'credit balance is too low'}},400));assert.equal(post().error,'setup');assert.equal(sent.length,1);});
check(()=>{reset(reply(good,'refusal'));assert.equal(post().error,'declined');reset(reply(good,'max_tokens'));assert.equal(post().error,'busy');});
check(()=>{assert(!ctx.doGet().includes('secret-key'));assert.equal(JSON.parse(ctx.doPost({postData:{contents:'nonsense'}})).error,'busy');});
const page=fs.readFileSync('dist/interview-coach.js','utf8'),web={};vm.createContext(web);vm.runInContext(page+';globalThis.t={coachFeedbackHTML,coachQuestionList,coachHasPrivateDetails,COACH_URL,coachRule}',web);
check(()=>{const h=web.t.coachFeedbackHTML({...good,good:'<img src=x onerror=alert(1)>'});assert(!h.includes('<img'));assert(h.includes('<mark>[add]</mark>'));});
check(()=>{const h=web.t.coachFeedbackHTML({...good,status:'wellbeing',improve:'MODEL TEXT'});assert(h.includes('1771')&&h.includes('1767')&&!h.includes('MODEL TEXT'));});
check(()=>{assert.equal(web.t.coachQuestionList('ite').length,12);assert(web.t.coachHasPrivateDetails('call 91234567'));assert(!web.t.coachHasPrivateDetails('I scored 85 in 2026 for 3 subjects'));});
check(()=>{assert(web.t.COACH_URL===''||/^https:\/\/script\.google\.com\/.+\/exec$/.test(web.t.COACH_URL));assert(!/sk-ant-/.test(page));});
check(()=>{for(const route of ['poly','ite'])for(const q of web.t.coachQuestionList(route)){post({question:q+web.t.coachRule});assert(sent.at(-1).body.messages[0].content.includes('<question>'+q+web.t.coachRule+'</question>'),q);}});
console.log(count+' interview coach checks passed.');
