
const agents = {
  manager: {
    name: "Manager",
    role: "Team leader",
    emoji: "🧑‍✈️",
    desc: "Plans work and coordinates the team."
  },
  coder: {
    name: "Developer",
    role: "Software engineer",
    emoji: "👩‍💻",
    desc: "Builds features and writes code."
  },
  researcher: {
    name: "Researcher",
    role: "Research analyst",
    emoji: "🧑‍🔬",
    desc: "Researches topics and finds answers."
  },
  tester: {
    name: "Tester",
    role: "Quality assurance",
    emoji: "🧪",
    desc: "Tests work and finds bugs."
  },
  reviewer: {
    name: "Reviewer",
    role: "Quality reviewer",
    emoji: "🛡️",
    desc: "Reviews quality and security."
  }
};

const API_URL = "https://ai-office-api.hazwan2046.workers.dev";

let tasks = [];
let completed = 0;
let selectedAgent = "manager";
let chatHistory = [];
let agentStates = {};
let agentAssignments = {};
let agentActivity = {};
let walkers = {};

const $ = s => document.querySelector(s);

// BACKEND / FRONTEND AGENT NAME MAPPING
function normalizeAgent(id) {
  return id === "developer" ? "coder" : id;
}

function getAgentTask(id) {
  return agentAssignments[id] || "No current assignment";
}

/* NAVIGATION */

function showTab(tab) {
  document.querySelectorAll(".tab").forEach(b =>
    b.classList.toggle("active", b.dataset.tab === tab)
  );

  document.querySelectorAll(".view").forEach(v =>
    v.classList.remove("active")
  );

  const view = $("#" + tab + "View");
  if (view) view.classList.add("active");
}

document.querySelectorAll(".tab").forEach(b =>
  b.addEventListener("click", () =>
    showTab(b.dataset.tab)
  )
);

/* AGENT PROFILES */

function openAgent(id) {
  selectedAgent = id;

  const a = agents[id];

  $("#agentDetails").innerHTML = `
    <div style="font-size:38px;margin:8px 0">${a.emoji}</div>
    <p class="eyebrow">TEAM MEMBER</p>
    <h2>${a.name}</h2>
    <p class="muted" style="font-size:12px">${a.role}</p>
    <p style="font-size:12px;line-height:1.6">${a.desc}</p>
    <hr>
    <p><b>Status:</b> ${(agentStates[id] || "idle").toUpperCase()}</p>
    <p><b>Assignment:</b> ${escapeHtml(getAgentTask(id))}</p>
    <p><b>Activity:</b> ${escapeHtml(agentActivity[id] || "Waiting for work")}</p>
  `;

  $("#assignInput").value = "";
  $("#agentDialog").showModal();
}

document.querySelectorAll(".desk").forEach(d =>
  d.addEventListener("click", () =>
    openAgent(d.dataset.agent)
  )
);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

/* ACTIVITY LOG */

function logActivity(message) {
  const activity = {
    message,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })
  };

  agentActivity.log = agentActivity.log || [];
  agentActivity.log.unshift(activity);
  agentActivity.log = agentActivity.log.slice(0, 20);
}

/* AGENT STATES */

function setAgentState(id, state, activity) {
  id = normalizeAgent(id);

  if (!agents[id]) return;

  agentStates[id] = state;

  if (activity) {
    agentActivity[id] = activity;
    logActivity(`${agents[id].name}: ${activity}`);
  }

  if (state === "meeting") {
    moveToMeeting(id);
  } else {
    moveToDesk(id);
  }

  render();
}

/* TASK MANAGEMENT */

function addTask(text, worker) {
  if (!text.trim()) return null;

  worker = normalizeAgent(worker);

  if (!agents[worker]) worker = "manager";

  const id = Date.now() + Math.random();

  tasks.unshift({
    id,
    text: text.trim(),
    worker,
    status: "Queued"
  });

  agentAssignments[worker] = text.trim();

  setAgentState(worker, "working", "Working on assigned task");

  render();

  return id;
}

function finishTask(id) {
  const task = tasks.find(t => t.id == id);

  if (!task || task.status === "Done") return;

  task.status = "Done";
  completed++;

  const stillBusy = tasks.some(t =>
    t.worker === task.worker && t.status !== "Done"
  );

  if (!stillBusy) {
    agentAssignments[task.worker] = "";
    setAgentState(task.worker, "idle", "Task completed");
  }

  render();
}

/* MANAGER DELEGATION RESULTS */

function processDelegation(data, managerTaskId) {
  const plan = Array.isArray(data.plan) ? data.plan : [];
  const worklog = Array.isArray(data.worklog) ? data.worklog : [];

  // Mark Manager as coordinating.
  setAgentState("manager", "meeting", "Coordinating team results");

  // Match each worker's assignment to its returned result.
  plan.forEach(item => {
    const worker = normalizeAgent(item.agent);

    if (!agents[worker]) return;

    const assignment = String(item.task || "");

    agentAssignments[worker] = assignment;

    const result = worklog.find(w =>
      normalizeAgent(w.agent) === worker
    );

    const taskId = addDelegatedTask(
      assignment,
      worker,
      Boolean(result)
    );

    setAgentState(
      worker,
      result ? "completed" : "idle",
      result ? "Assignment completed" : "No result returned"
    );
  });

  // Complete original Manager request.
  const managerTask = tasks.find(t => t.id === managerTaskId);

  if (managerTask) {
    managerTask.status = "Done";
    completed++;
  }

  // Manager delivers final response.
  agentAssignments.manager = "";
  setAgentState("manager", "completed", "Final report delivered");

  render();

  // Return everyone to idle after short celebration.
  setTimeout(() => {
    Object.keys(agents).forEach(id => {
      if (agentStates[id] === "completed") {
        agentAssignments[id] = "";
        setAgentState(id, "idle", "Waiting for next assignment");
      }
    });
  }, 5000);
}

function addDelegatedTask(text, worker, hasResult) {
  const id = Date.now() + Math.random();

  tasks.unshift({
    id,
    text,
    worker,
    status: hasResult ? "Done" : "Failed"
  });

  if (hasResult) completed++;

  return id;
}

/* DASHBOARD */

function render() {
  const active = tasks.filter(t =>
    t.status !== "Done" && t.status !== "Failed"
  ).length;

  $("#taskCount").textContent = String(active).padStart(2, "0");
  $("#doneCount").textContent = String(completed).padStart(2, "0");

  $("#taskList").innerHTML = tasks.length
    ? tasks.map(t => `
      <div class="task">
        <div>
          <b>${escapeHtml(t.text)}</b>
          <small>${agents[t.worker]?.name || "Unknown"} · ${t.status}</small>
        </div>
        <button data-done="${t.id}"
          ${t.status === "Done" || t.status === "Failed" ? "disabled" : ""}>
          ${t.status === "Done" ? "Done" :
            t.status === "Failed" ? "Failed" : "Complete"}
        </button>
      </div>
    `).join("")
    : '<p class="muted">No tasks yet. Create first task.</p>';

  document.querySelectorAll("[data-done]").forEach(b => {
    b.addEventListener("click", () =>
      finishTask(b.dataset.done)
    );
  });

  $("#activityList").innerHTML = Object.entries(agents).map(([id, a]) => {
    const status = agentStates[id] || "idle";

    return `
      <div class="activity">
        <span class="avatar">${a.emoji}</span>
        <div>
          <b>${a.name}</b>
          <small>${escapeHtml(agentAssignments[id] || a.role)}</small>
        </div>
        <em class="status ${status}">
          ${status.toUpperCase()}
        </em>
      </div>
    `;
  }).join("");

  updateDeskStatuses();
}

function renderActivityLog() {
  const logs = agentActivity.log || [];

  if (!logs.length) return;

  const latest = logs.slice(0, 5);

  $("#activityList").dataset.lastUpdate =
    latest.map(x => x.message).join("|");
}

/* AGENT MOVEMENT */

function createWalkers() {
  const layer = $("#agentWalkLayer");
  if (!layer) return;

  layer.innerHTML = "";
  walkers = {};

  Object.entries(agents).forEach(([id, a]) => {
    const walker = document.createElement("div");

    walker.className = "walker stopped";
    walker.dataset.agent = id;

    walker.innerHTML = `
      <span class="walker-face">${a.emoji}</span>
      <span class="walker-name">${a.name}</span>
    `;

    layer.appendChild(walker);
    walkers[id] = walker;
  });

  setTimeout(() => {
    Object.keys(agents).forEach(id => moveToDesk(id));
  }, 300);
}

function moveAgent(id, target, stopped = false) {
  const layer = $("#agentWalkLayer");
  const walker = walkers[id];

  if (!layer || !walker || !target) return;

  const layerRect = layer.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();

  const x = targetRect.left + targetRect.width / 2 - layerRect.left;
  const y = targetRect.top + targetRect.height / 2 - layerRect.top;

  walker.classList.toggle("stopped", stopped);

  walker.style.transform =
    `translate(${x}px, ${y}px) translate(-50%, -50%)`;
}

function moveToDesk(id) {
  const desk = document.querySelector(
    `.desk[data-agent="${id}"]`
  );

  moveAgent(id, desk, true);
}

function moveToMeeting(id) {
  const meeting = $(".meeting");
  moveAgent(id, meeting, false);
}

function updateDeskStatuses() {
  document.querySelectorAll(".desk").forEach(d => {
    const id = d.dataset.agent;
    const status = agentStates[id] || "idle";
    const label = d.querySelector(".status");

    if (!label) return;

    label.className = "status " + status;
    label.textContent = status.toUpperCase();
  });
}

/* ASSIGNMENT CONTROLS */

$("#assignBtn").addEventListener("click", () => {
  const id = addTask($("#assignInput").value, selectedAgent);

  if (id) {
    $("#agentDialog").close();
    moveToDesk(selectedAgent);
  }
});

$("#newTaskBtn").addEventListener("click", () =>
  $("#taskDialog").showModal()
);

$("#createTaskBtn").addEventListener("click", () => {
  const worker = $("#workerSelect").value;
  const id = addTask($("#taskInput").value, worker);

  if (id) {
    $("#taskInput").value = "";
    $("#taskDialog").close();
  }
});

/* CHAT */

function addBubble(who, text, kind) {
  const d = document.createElement("div");
  d.className = "bubble " + kind;

  const b = document.createElement("b");
  b.textContent = who;

  const p = document.createElement("p");
  p.textContent = text;

  d.append(b, p);
  $("#chatLog").append(d);
  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;

  return d;
}

$("#chatForm").addEventListener("submit", async e => {
  e.preventDefault();

  const text = $("#prompt").value.trim();
  if (!text) return;

  $("#prompt").value = "";

  addBubble("You", text, "user");

  const taskId = addTask(text, "manager");

  setAgentState("manager", "meeting", "Planning team assignments");

  const loading = addBubble(
    "Manager",
    "Planning and coordinating team...",
    "bot"
  );

  try {
    const response = await fetch(API_URL + "/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        agent: "manager",
        message: text,
        history: chatHistory
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `${data.stage || "API"}: ${data.details || data.error || "Request failed"}`
      );
    }

    loading.querySelector("p").textContent = data.reply;

    chatHistory.push(
      { role: "user", text },
      { role: "model", text: data.reply }
    );

    chatHistory = chatHistory.slice(-12);

    processDelegation(data, taskId);

  } catch (error) {
    loading.querySelector("p").textContent =
      "Connection error: " + error.message;

    const task = tasks.find(t => t.id === taskId);

    if (task) task.status = "Failed";

    setAgentState("manager", "idle", "Request failed");

    render();
  }

  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
});

/* MENU */

$("#menuBtn").addEventListener("click", () =>
  showTab("dashboard")
);

/* INITIALIZE */

Object.keys(agents).forEach(id => {
  agentStates[id] = "idle";
  agentAssignments[id] = "";
  agentActivity[id] = "Waiting for work";
});

render();
createWalkers();

window.addEventListener("resize", () => {
  Object.keys(agents).forEach(id => {
    if (agentStates[id] === "meeting") {
      moveToMeeting(id);
    } else {
      moveToDesk(id);
    }
  });
});
