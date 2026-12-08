
const agents = {
  manager: {
    name: "Manager", role: "Team leader",
    emoji: "🧑‍✈️",
    desc: "Plans work and coordinates the team."
  },
  coder: {
    name: "Developer", role: "Software engineer",
    emoji: "👩‍💻",
    desc: "Builds features and writes code."
  },
  researcher: {
    name: "Researcher", role: "Research analyst",
    emoji: "🧑‍🔬",
    desc: "Researches topics and finds answers."
  },
  tester: {
    name: "Tester", role: "Quality assurance",
    emoji: "🧪",
    desc: "Tests work and finds bugs."
  },
  reviewer: {
    name: "Reviewer", role: "Quality reviewer",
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
let walkers = {};

const $ = s => document.querySelector(s);

function showTab(tab) {
  document.querySelectorAll(".tab").forEach(b =>
    b.classList.toggle("active", b.dataset.tab === tab)
  );

  document.querySelectorAll(".view").forEach(v =>
    v.classList.remove("active")
  );

  $("#" + tab + "View").classList.add("active");
}

document.querySelectorAll(".tab").forEach(b =>
  b.addEventListener("click", () => showTab(b.dataset.tab))
);

function openAgent(id) {
  selectedAgent = id;
  const a = agents[id];

  $("#agentDetails").innerHTML = `
    <div style="font-size:38px;margin:8px 0">${a.emoji}</div>
    <p class="eyebrow">TEAM MEMBER</p>
    <h2>${a.name}</h2>
    <p class="muted" style="font-size:12px">${a.role}</p>
    <p style="font-size:12px;line-height:1.6">${a.desc}</p>
  `;

  $("#assignInput").value = "";
  $("#agentDialog").showModal();
}

document.querySelectorAll(".desk").forEach(d =>
  d.addEventListener("click", () => openAgent(d.dataset.agent))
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

/* TASK MANAGEMENT */

function addTask(text, worker) {
  if (!text.trim()) return;

  const id = Date.now() + Math.random();

  tasks.unshift({
    id,
    text: text.trim(),
    worker,
    status: "Queued"
  });

  setAgentState(worker, "working");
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
    setAgentState(task.worker, "idle");
  }

  render();
}

function render() {
  const active = tasks.filter(t => t.status !== "Done").length;

  $("#taskCount").textContent = String(active).padStart(2, "0");
  $("#doneCount").textContent = String(completed).padStart(2, "0");

  $("#taskList").innerHTML = tasks.length
    ? tasks.map(t => `
      <div class="task">
        <div>
          <b>${escapeHtml(t.text)}</b>
          <small>${agents[t.worker].name} · ${t.status}</small>
        </div>
        <button data-done="${t.id}">
          ${t.status === "Done" ? "Done" : "Complete"}
        </button>
      </div>
    `).join("")
    : '<p class="muted">No tasks yet. Create first task.</p>';

  document.querySelectorAll("[data-done]").forEach(b => {
    b.addEventListener("click", () => finishTask(b.dataset.done));
  });

  $("#activityList").innerHTML = Object.entries(agents).map(([id, a]) => `
    <div class="activity">
      <span class="avatar">${a.emoji}</span>
      <div>
        <b>${a.name}</b>
        <small>${a.role}</small>
      </div>
      <em class="status ${agentStates[id] || "idle"}">
        ${(agentStates[id] || "idle").toUpperCase()}
      </em>
    </div>
  `).join("");

  updateDeskStatuses();
}

/* AGENT MOVEMENT */

function createWalkers() {
  const layer = $("#agentWalkLayer");
  if (!layer) return;

  layer.innerHTML = "";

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
  const desk = document.querySelector(`.desk[data-agent="${id}"]`);
  moveAgent(id, desk, true);
}

function moveToMeeting(id) {
  const meeting = document.querySelector(".meeting");
  moveAgent(id, meeting, false);
}

function setAgentState(id, state) {
  agentStates[id] = state;

  if (state === "meeting") {
    moveToMeeting(id);
  } else {
    moveToDesk(id);
  }

  render();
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

function callTeamMeeting() {
  Object.keys(agents).forEach(id => {
    agentStates[id] = "meeting";
    moveToMeeting(id);
  });

  render();

  setTimeout(() => {
    Object.keys(agents).forEach(id => {
      const busy = tasks.some(t =>
        t.worker === id && t.status !== "Done"
      );

      setAgentState(id, busy ? "working" : "idle");
    });
  }, 4500);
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

  setAgentState("manager", "working");
  moveToMeeting("manager");

  const loading = addBubble("Manager", "Thinking...", "bot");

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
      throw new Error(data.details || data.error || "API request failed");
    }

    loading.querySelector("p").textContent = data.reply;

    chatHistory.push(
      { role: "user", text },
      { role: "model", text: data.reply }
    );

    chatHistory = chatHistory.slice(-12);

    const task = tasks.find(t => t.id === taskId);
    if (task) task.status = "Awaiting delegation";

    setAgentState("manager", "idle");
    render();

  } catch (error) {
    loading.querySelector("p").textContent =
      "Connection error: " + error.message;

    setAgentState("manager", "idle");

    const task = tasks.find(t => t.id === taskId);
    if (task) task.status = "Failed";

    render();
  }

  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
});

$("#menuBtn").addEventListener("click", () =>
  showTab("dashboard")
);

/* INITIALIZE */

Object.keys(agents).forEach(id => {
  agentStates[id] = "idle";
});

render();
createWalkers();

window.addEventListener("resize", () => {
  Object.keys(agents).forEach(id => {
    const state = agentStates[id];

    if (state === "meeting") {
      moveToMeeting(id);
    } else {
      moveToDesk(id);
    }
  });
});
