const agents={
 manager:{name:"Manager",role:"Team leader",emoji:"🧑‍✈️",desc:"Plans work, breaks requests into tasks and coordinates the team."},
 coder:{name:"Developer",role:"Software engineer",emoji:"👩‍💻",desc:"Builds features, writes code and proposes fixes."},
 researcher:{name:"Researcher",role:"Research analyst",emoji:"🧑‍🔬",desc:"Finds documentation, compares options and reports findings."},
 tester:{name:"Tester",role:"Quality assurance",emoji:"🧪",desc:"Checks requirements, tests flows and finds edge cases."},
 reviewer:{name:"Reviewer",role:"Quality reviewer",emoji:"🛡️",desc:"Reviews output for correctness, security and maintainability."}
};
const API_URL="https://ai-office-api.hazwan2046.workers.dev";
let tasks=[],completed=0,selectedAgent="manager";
let chatHistory=[];
const $=s=>document.querySelector(s);
function showTab(tab){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));$("#"+tab+"View").classList.add("active")}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
function openAgent(id){selectedAgent=id;const a=agents[id];$("#agentDetails").innerHTML=`<div style="font-size:38px;margin:8px 0">${a.emoji}</div><p class="eyebrow">TEAM MEMBER</p><h2>${a.name}</h2><p class="muted" style="font-size:12px">${a.role}</p><p style="font-size:12px;line-height:1.6">${a.desc}</p>`;$("#assignInput").value="";$("#agentDialog").showModal()}
document.querySelectorAll(".desk").forEach(d=>d.addEventListener("click",()=>openAgent(d.dataset.agent)));
function addTask(text,worker){if(!text.trim())return;const id=Date.now();tasks.unshift({id,text:text.trim(),worker,status:"Queued"});render();return id}
function render(){const active=tasks.filter(t=>t.status!=="Done").length;$("#taskCount").textContent=String(active).padStart(2,"0");$("#doneCount").textContent=String(completed).padStart(2,"0");$("#taskList").innerHTML=tasks.length?tasks.map(t=>`<div class="task"><div><b>${escapeHtml(t.text)}</b><small>${agents[t.worker].name} · ${t.status}</small></div><button data-done="${t.id}">${t.status==="Done"?"Done":"Complete"}</button></div>`).join(""):'<p class="muted">No tasks yet. Create first task.</p>';document.querySelectorAll("[data-done]").forEach(b=>b.addEventListener("click",()=>{const t=tasks.find(x=>x.id==b.dataset.done);if(t&&t.status!=="Done"){t.status="Done";completed++;render()}}));$("#activityList").innerHTML=Object.entries(agents).map(([id,a])=>`<div class="activity"><span class="avatar">${a.emoji}</span><div><b>${a.name}</b><small>${a.role}</small></div><em class="status">${tasks.some(t=>t.worker===id&&t.status!=="Done")?"ASSIGNED":"IDLE"}</em></div>`).join("")}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#assignBtn").addEventListener("click",()=>{const id=addTask($("#assignInput").value,selectedAgent);if(id)$("#agentDialog").close()});
$("#newTaskBtn").addEventListener("click",()=>$("#taskDialog").showModal());
$("#createTaskBtn").addEventListener("click",()=>{addTask($("#taskInput").value,$("#workerSelect").value);$("#taskInput").value="";$("#taskDialog").close()});
function addBubble(who,text,kind){const d=document.createElement("div");d.className="bubble "+kind;const b=document.createElement("b");b.textContent=who;const p=document.createElement("p");p.textContent=text;d.append(b,p);$("#chatLog").append(d);$("#chatLog").scrollTop=$("#chatLog").scrollHeight}
$("#chatForm").addEventListener("submit",async e=>{
 e.preventDefault();

 const text=$("#prompt").value.trim();
 if(!text)return;

 $("#prompt").value="";
 addBubble("You",text,"user");

 addTask(text,"manager");
 addBubble("Manager","Thinking...","bot");

 const bubbles=$("#chatLog").querySelectorAll(".bubble.bot");
 const loadingBubble=bubbles[bubbles.length-1];

 try{
  const response=await fetch(API_URL+"/api/chat",{
   method:"POST",
   headers:{"Content-Type":"application/json"},
   body:JSON.stringify({
    agent:"manager",
    message:text,
    history:chatHistory
   })
  });

  const data=await response.json();

  if(!response.ok){
   throw new Error(data.details||data.error||"API request failed");
  }

  loadingBubble.querySelector("p").textContent=data.reply;

  chatHistory.push(
   {role:"user",text:text},
   {role:"model",text:data.reply}
  );

  chatHistory=chatHistory.slice(-12);

 }catch(error){
  loadingBubble.querySelector("p").textContent=
   "Connection error: "+error.message;
 }

 $("#chatLog").scrollTop=$("#chatLog").scrollHeight;
});
$("#menuBtn").addEventListener("click",()=>showTab("dashboard"));
render();
