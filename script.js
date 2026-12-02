var volunteers = JSON.parse(localStorage.getItem("volunteers")) || [];
var events = JSON.parse(localStorage.getItem("events")) || [];
var tasks = JSON.parse(localStorage.getItem("tasks")) || [];
var assignments = JSON.parse(localStorage.getItem("assignments")) || [];
var editingId = null;
var messageTimer = null;
var categories = ["Registration", "Hospitality", "Technical", "Stage"];

function saveData() {
  localStorage.setItem("volunteers", JSON.stringify(volunteers));
  localStorage.setItem("events", JSON.stringify(events));
  localStorage.setItem("tasks", JSON.stringify(tasks));
  localStorage.setItem("assignments", JSON.stringify(assignments));
}

function $(id) { return document.getElementById(id); }

function showMessage(text, type) {
  var box = $("message");
  box.textContent = text;
  box.className = type;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(function () { box.className = ""; }, 4000);
}

function clean(text) {
  var div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function getVolunteer(id) {
  for (var i = 0; i < volunteers.length; i++) {
    if (volunteers[i].id === id) return volunteers[i];
  }
  return null;
}

function getEvent(id) {
  for (var i = 0; i < events.length; i++) {
    if (events[i].id === id) return events[i];
  }
  return null;
}

function getTask(id) {
  for (var i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) return tasks[i];
  }
  return null;
}

function countAssigned(taskId) {
  var count = 0;
  for (var i = 0; i < assignments.length; i++) {
    if (assignments[i].taskId === taskId) count++;
  }
  return count;
}

function isAssigned(volunteerId, taskId) {
  for (var i = 0; i < assignments.length; i++) {
    if (assignments[i].volunteerId === volunteerId && assignments[i].taskId === taskId) return true;
  }
  return false;
}

function showPage(name) {
  var pages = document.getElementsByClassName("page");
  for (var i = 0; i < pages.length; i++) pages[i].classList.add("hidden");
  $(name).classList.remove("hidden");
  var buttons = $("nav").getElementsByTagName("button");
  for (var j = 0; j < buttons.length; j++) {
    if (buttons[j].getAttribute("data-page") === name) buttons[j].classList.add("active");
    else buttons[j].classList.remove("active");
  }
  if (name === "dashboard") showDashboard();
  if (name === "events") showEvents();
  if (name === "volunteers") showVolunteers();
  if (name === "tasks") { fillEventLists(); showTasks(); }
  if (name === "allocation") fillAllocationLists();
  if (name === "attendance") showAssignments();
}

$("nav").addEventListener("click", function (e) {
  var page = e.target.getAttribute("data-page");
  if (page) showPage(page);
});

function showDashboard() {
  var total = assignments.length;
  var completed = 0, present = 0, slots = 0;
  for (var i = 0; i < assignments.length; i++) {
    if (assignments[i].progress === "Completed") completed++;
    if (assignments[i].attendance === "Present") present++;
  }
  for (var t = 0; t < tasks.length; t++) slots += Number(tasks[t].needed);
  var percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  var filledPercent = slots === 0 ? 0 : Math.round((total / slots) * 100);
  $("stats").innerHTML =
    '<div class="stat"><b>' + volunteers.length + '</b>Volunteers</div>' +
    '<div class="stat"><b>' + events.length + '</b>Events</div>' +
    '<div class="stat"><b>' + tasks.length + '</b>Tasks</div>' +
    '<div class="stat"><b>' + filledPercent + '%</b>Slots filled</div>' +
    '<div class="stat"><b>' + present + '</b>Marked present</div>' +
    '<div class="stat"><b>' + percent + '%</b>Work completed</div>';
  var html = "<tr><th>Duty</th><th>Tasks</th><th>Slots filled</th><th>Completed</th><th>Progress</th></tr>";
  for (var c = 0; c < categories.length; c++) {
    var name = categories[c], taskCount = 0, needed = 0, filled = 0, done = 0;
    for (var k = 0; k < tasks.length; k++) {
      if (tasks[k].category === name) { taskCount++; needed += Number(tasks[k].needed); }
    }
    for (var a = 0; a < assignments.length; a++) {
      var task = getTask(assignments[a].taskId);
      if (task && task.category === name) {
        filled++;
        if (assignments[a].progress === "Completed") done++;
      }
    }
    var pct = filled === 0 ? 0 : Math.round((done / filled) * 100);
    html += "<tr><td>" + name + "</td><td>" + taskCount + "</td><td>" + filled + " / " + needed + "</td><td>" + done +
            '</td><td><div class="bar"><div style="width:' + pct + '%"></div></div>' + pct + "%</td></tr>";
  }
  $("categoryTable").innerHTML = html;
}

function resetVolunteerForm() {
  editingId = null;
  $("vName").value = "";
  $("vEmail").value = "";
  $("vPhone").value = "";
  $("vPref").value = "";
  $("volunteerFormTitle").textContent = "Add a volunteer";
  $("saveVolunteerBtn").textContent = "Save volunteer";
  $("cancelVolunteerBtn").classList.add("hidden");
}

$("saveVolunteerBtn").addEventListener("click", function () {
  var name = $("vName").value.trim();
  var email = $("vEmail").value.trim().toLowerCase();
  var phone = $("vPhone").value.trim();
  var pref = $("vPref").value;
  if (name.length < 3) return showMessage("Name must be at least 3 characters.", "error");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showMessage("Please enter a valid email address.", "error");
  if (!/^\d{10}$/.test(phone)) return showMessage("Phone number must be exactly 10 digits.", "error");
  if (pref === "") return showMessage("Please choose a preferred duty.", "error");
  for (var i = 0; i < volunteers.length; i++) {
    if (volunteers[i].email === email && volunteers[i].id !== editingId) {
      return showMessage("A volunteer with this email already exists.", "error");
    }
  }
  if (editingId === null) {
    volunteers.push({ id: Date.now(), name: name, email: email, phone: phone, preference: pref });
    showMessage("Volunteer added successfully.", "success");
  } else {
    var v = getVolunteer(editingId);
    v.name = name; v.email = email; v.phone = phone; v.preference = pref;
    showMessage("Volunteer updated successfully.", "success");
  }
  saveData();
  resetVolunteerForm();
  showVolunteers();
});

$("cancelVolunteerBtn").addEventListener("click", resetVolunteerForm);

function showVolunteers() {
  var search = $("vSearch").value.toLowerCase();
  var filter = $("vFilter").value;
  var html = "<tr><th>Name</th><th>Email</th><th>Phone</th><th>Preferred duty</th><th>Tasks</th><th>Actions</th></tr>";
  var shown = 0;
  for (var i = 0; i < volunteers.length; i++) {
    var v = volunteers[i];
    var matchSearch = v.name.toLowerCase().indexOf(search) !== -1 || v.email.indexOf(search) !== -1;
    var matchFilter = filter === "All" || v.preference === filter;
    if (matchSearch && matchFilter) {
      var taskCount = 0;
      for (var a = 0; a < assignments.length; a++) {
        if (assignments[a].volunteerId === v.id) taskCount++;
      }
      html += "<tr><td>" + clean(v.name) + "</td><td>" + clean(v.email) + "</td><td>" + v.phone + "</td><td>" + v.preference +
              "</td><td>" + taskCount + '</td><td><button class="small" onclick="editVolunteer(' + v.id + ')">Edit</button> ' +
              '<button class="small red" onclick="deleteVolunteer(' + v.id + ')">Delete</button></td></tr>';
      shown++;
    }
  }
  if (shown === 0) html += '<tr><td colspan="6" class="empty">No volunteers found.</td></tr>';
  $("volunteerTable").innerHTML = html;
}

function editVolunteer(id) {
  var v = getVolunteer(id);
  editingId = id;
  $("vName").value = v.name;
  $("vEmail").value = v.email;
  $("vPhone").value = v.phone;
  $("vPref").value = v.preference;
  $("volunteerFormTitle").textContent = "Edit volunteer";
  $("saveVolunteerBtn").textContent = "Update volunteer";
  $("cancelVolunteerBtn").classList.remove("hidden");
  window.scrollTo(0, 0);
}

function deleteVolunteer(id) {
  if (!confirm("Delete this volunteer and their assignments?")) return;
  var keep = [];
  for (var i = 0; i < volunteers.length; i++) if (volunteers[i].id !== id) keep.push(volunteers[i]);
  volunteers = keep;
  var keepA = [];
  for (var j = 0; j < assignments.length; j++) if (assignments[j].volunteerId !== id) keepA.push(assignments[j]);
  assignments = keepA;
  if (editingId === id) resetVolunteerForm();
  saveData();
  showVolunteers();
  showMessage("Volunteer deleted.", "success");
}

$("vSearch").addEventListener("input", showVolunteers);

$("vFilter").addEventListener("change", showVolunteers);

$("saveEventBtn").addEventListener("click", function () {
  var name = $("eName").value.trim();
  var date = $("eDate").value;
  var location = $("eLocation").value.trim();
  if (name.length < 3) return showMessage("Event name must be at least 3 characters.", "error");
  if (date === "") return showMessage("Please pick an event date.", "error");
  if (location.length < 2) return showMessage("Please enter the event location.", "error");
  for (var i = 0; i < events.length; i++) {
    if (events[i].name.toLowerCase() === name.toLowerCase() && events[i].date === date) {
      return showMessage("This event is already added for that date.", "error");
    }
  }
  events.push({ id: Date.now(), name: name, date: date, location: location });
  saveData();
  $("eName").value = ""; $("eDate").value = ""; $("eLocation").value = "";
  showEvents();
  showMessage("Event added successfully.", "success");
});

function showEvents() {
  var search = $("eSearch").value.toLowerCase();
  var html = "<tr><th>Event</th><th>Date</th><th>Location</th><th>Tasks</th><th>Volunteers assigned</th><th>Action</th></tr>";
  var shown = 0;
  for (var i = 0; i < events.length; i++) {
    var e = events[i];
    if (e.name.toLowerCase().indexOf(search) !== -1 || e.location.toLowerCase().indexOf(search) !== -1) {
      var taskCount = 0, assignedCount = 0;
      for (var t = 0; t < tasks.length; t++) {
        if (tasks[t].eventId === e.id) {
          taskCount++;
          assignedCount += countAssigned(tasks[t].id);
        }
      }
      html += "<tr><td>" + clean(e.name) + "</td><td>" + e.date + "</td><td>" + clean(e.location) + "</td><td>" + taskCount +
              "</td><td>" + assignedCount + '</td><td><button class="small red" onclick="deleteEvent(' + e.id + ')">Delete</button></td></tr>';
      shown++;
    }
  }
  if (shown === 0) html += '<tr><td colspan="6" class="empty">No events yet. Add one above.</td></tr>';
  $("eventTable").innerHTML = html;
}

function deleteEvent(id) {
  if (!confirm("Delete this event and all its tasks and assignments?")) return;
  var keepEvents = [];
  for (var i = 0; i < events.length; i++) if (events[i].id !== id) keepEvents.push(events[i]);
  events = keepEvents;
  var keepTasks = [];
  var removedTaskIds = [];
  for (var j = 0; j < tasks.length; j++) {
    if (tasks[j].eventId === id) removedTaskIds.push(tasks[j].id);
    else keepTasks.push(tasks[j]);
  }
  tasks = keepTasks;
  var keepA = [];
  for (var k = 0; k < assignments.length; k++) {
    if (removedTaskIds.indexOf(assignments[k].taskId) === -1) keepA.push(assignments[k]);
  }
  assignments = keepA;
  saveData();
  showEvents();
  showMessage("Event deleted.", "success");
}

$("eSearch").addEventListener("input", showEvents);

function fillEventLists() {
  var oldFilter = $("tEventFilter").value || "All";
  var formHtml = '<option value="">-- Select event --</option>';
  var filterHtml = '<option value="All">All events</option>';
  for (var i = 0; i < events.length; i++) {
    formHtml += '<option value="' + events[i].id + '">' + clean(events[i].name) + "</option>";
    filterHtml += '<option value="' + events[i].id + '">' + clean(events[i].name) + "</option>";
  }
  $("tEvent").innerHTML = formHtml;
  $("tEventFilter").innerHTML = filterHtml;
  $("tEventFilter").value = oldFilter;
  if ($("tEventFilter").value === "") $("tEventFilter").value = "All";
}

$("saveTaskBtn").addEventListener("click", function () {
  var eventId = Number($("tEvent").value);
  var title = $("tTitle").value.trim();
  var category = $("tCategory").value;
  var date = $("tDate").value;
  var needed = Number($("tNeeded").value);
  if (events.length === 0) return showMessage("Add an event first, then create tasks for it.", "error");
  if (!eventId) return showMessage("Please choose the event this task belongs to.", "error");
  if (title.length < 3) return showMessage("Task name must be at least 3 characters.", "error");
  if (category === "") return showMessage("Please choose a duty type.", "error");
  if (date === "") return showMessage("Please pick a date.", "error");
  if (needed < 1 || needed > 50 || needed % 1 !== 0) return showMessage("Volunteers needed must be a whole number from 1 to 50.", "error");
  tasks.push({ id: Date.now(), eventId: eventId, title: title, category: category, date: date, needed: needed });
  saveData();
  $("tTitle").value = ""; $("tCategory").value = ""; $("tDate").value = ""; $("tNeeded").value = ""; $("tEvent").value = "";
  showTasks();
  showMessage("Task added successfully.", "success");
});

function showTasks() {
  var filter = $("tFilter").value;
  var eventFilter = $("tEventFilter").value;
  var html = "<tr><th>Event</th><th>Task</th><th>Duty</th><th>Date</th><th>Filled</th><th>Status</th><th>Action</th></tr>";
  var shown = 0;
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var matchDuty = filter === "All" || t.category === filter;
    var matchEvent = eventFilter === "All" || String(t.eventId) === eventFilter;
    if (matchDuty && matchEvent) {
      var ev = getEvent(t.eventId);
      var assigned = countAssigned(t.id);
      var pct = Math.round((assigned / t.needed) * 100);
      var status = assigned >= t.needed ? "Full" : "Needs volunteers";
      html += "<tr><td>" + (ev ? clean(ev.name) : "-") + "</td><td>" + clean(t.title) + "</td><td>" + t.category + "</td><td>" + t.date + "</td>" +
              '<td><div class="bar"><div style="width:' + Math.min(pct, 100) + '%"></div></div>' + assigned + " / " + t.needed + "</td>" +
              "<td>" + status + '</td><td><button class="small red" onclick="deleteTask(' + t.id + ')">Delete</button></td></tr>';
      shown++;
    }
  }
  if (shown === 0) html += '<tr><td colspan="7" class="empty">No tasks to show. Add one above.</td></tr>';
  $("taskTable").innerHTML = html;
}

function deleteTask(id) {
  if (!confirm("Delete this task and its assignments?")) return;
  var keep = [];
  for (var i = 0; i < tasks.length; i++) if (tasks[i].id !== id) keep.push(tasks[i]);
  tasks = keep;
  var keepA = [];
  for (var j = 0; j < assignments.length; j++) if (assignments[j].taskId !== id) keepA.push(assignments[j]);
  assignments = keepA;
  saveData();
  showTasks();
  showMessage("Task deleted.", "success");
}

$("tFilter").addEventListener("change", showTasks);

$("tEventFilter").addEventListener("change", showTasks);

function fillAllocationLists() {
  var vHtml = '<option value="">-- Select volunteer --</option>';
  for (var i = 0; i < volunteers.length; i++) {
    vHtml += '<option value="' + volunteers[i].id + '">' + clean(volunteers[i].name) + " (prefers " + volunteers[i].preference + ")</option>";
  }
  var tHtml = '<option value="">-- Select task --</option>';
  for (var j = 0; j < tasks.length; j++) {
    var t = tasks[j];
    var ev = getEvent(t.eventId);
    var evName = ev ? ev.name : "No event";
    tHtml += '<option value="' + t.id + '">' + clean(evName) + ": " + clean(t.title) + " - " + t.category + " (" + countAssigned(t.id) + "/" + t.needed + ")</option>";
  }
  $("aVolunteer").innerHTML = vHtml;
  $("aTask").innerHTML = tHtml;
}

function addAssignment(volunteerId, taskId) {
  assignments.push({ id: Date.now() + Math.floor(Math.random() * 1000), volunteerId: volunteerId, taskId: taskId, attendance: "Pending", progress: "Assigned" });
}

$("assignBtn").addEventListener("click", function () {
  var volunteerId = Number($("aVolunteer").value);
  var taskId = Number($("aTask").value);
  if (!volunteerId) return showMessage("Please select a volunteer.", "error");
  if (!taskId) return showMessage("Please select a task.", "error");
  if (isAssigned(volunteerId, taskId)) return showMessage("This volunteer is already assigned to that task.", "error");
  if (countAssigned(taskId) >= getTask(taskId).needed) return showMessage("This task already has enough volunteers.", "error");
  addAssignment(volunteerId, taskId);
  saveData();
  fillAllocationLists();
  showMessage("Volunteer assigned successfully.", "success");
});

$("autoBtn").addEventListener("click", function () {
  var added = 0;
  for (var t = 0; t < tasks.length; t++) {
    for (var v = 0; v < volunteers.length; v++) {
      if (countAssigned(tasks[t].id) >= tasks[t].needed) break;
      if (volunteers[v].preference === tasks[t].category && !isAssigned(volunteers[v].id, tasks[t].id)) {
        addAssignment(volunteers[v].id, tasks[t].id);
        added++;
      }
    }
  }
  saveData();
  fillAllocationLists();
  if (added === 0) showMessage("No new matches found. Add more volunteers or tasks.", "error");
  else showMessage(added + " volunteer(s) assigned based on preference.", "success");
});

function makeSelect(options, selected, id, field) {
  var html = '<select onchange="updateAssignment(' + id + ", '" + field + "', this.value)\">";
  for (var i = 0; i < options.length; i++) {
    html += "<option" + (options[i] === selected ? " selected" : "") + ">" + options[i] + "</option>";
  }
  return html + "</select>";
}

function showAssignments() {
  var search = $("sSearch").value.toLowerCase();
  var filter = $("sFilter").value;
  var html = "<tr><th>Volunteer</th><th>Task</th><th>Duty</th><th>Attendance</th><th>Progress</th><th>Action</th></tr>";
  var shown = 0;
  for (var i = 0; i < assignments.length; i++) {
    var a = assignments[i];
    var v = getVolunteer(a.volunteerId);
    var t = getTask(a.taskId);
    if (!v || !t) continue;
    var matchSearch = v.name.toLowerCase().indexOf(search) !== -1 || t.title.toLowerCase().indexOf(search) !== -1;
    var matchFilter = filter === "All" || a.progress === filter;
    if (matchSearch && matchFilter) {
      html += "<tr><td>" + clean(v.name) + "</td><td>" + clean(t.title) + "</td><td>" + t.category + "</td>" +
              "<td>" + makeSelect(["Pending", "Present", "Absent"], a.attendance, a.id, "attendance") + "</td>" +
              "<td>" + makeSelect(["Assigned", "In Progress", "Completed"], a.progress, a.id, "progress") + "</td>" +
              '<td><button class="small red" onclick="removeAssignment(' + a.id + ')">Remove</button></td></tr>';
      shown++;
    }
  }
  if (shown === 0) html += '<tr><td colspan="6" class="empty">No assignments to show yet.</td></tr>';
  $("assignmentTable").innerHTML = html;
}

function updateAssignment(id, field, value) {
  for (var i = 0; i < assignments.length; i++) {
    if (assignments[i].id === id) {
      if (field === "progress" && value !== "Assigned" && assignments[i].attendance !== "Present") {
        showMessage("Mark the volunteer as Present before changing progress.", "error");
        showAssignments();
        return;
      }
      if (field === "attendance" && value !== "Present" && assignments[i].progress !== "Assigned") {
        assignments[i].progress = "Assigned";
      }
      assignments[i][field] = value;
    }
  }
  saveData();
  showAssignments();
  showMessage("Record updated.", "success");
}

function removeAssignment(id) {
  var keep = [];
  for (var i = 0; i < assignments.length; i++) if (assignments[i].id !== id) keep.push(assignments[i]);
  assignments = keep;
  saveData();
  showAssignments();
  showMessage("Assignment removed.", "success");
}

$("sSearch").addEventListener("input", showAssignments);

$("sFilter").addEventListener("change", showAssignments);

showPage("dashboard");
