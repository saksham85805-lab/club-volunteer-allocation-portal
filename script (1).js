/* =====================================================================
   script.js  -  Logic for the Club Volunteer Allocation Portal
   Every line is explained. Lines marked "FIX" are bug fixes made
   during testing (see the summary at the end of each fix's comment).
   ===================================================================== */

// ---------- Data (loaded from Local Storage) ----------
// Read the saved volunteers text from the browser, convert it to an array; if nothing is saved yet (null), start with an empty array
var volunteers = JSON.parse(localStorage.getItem("volunteers")) || [];
// Same for events
var events = JSON.parse(localStorage.getItem("events")) || [];
// Same for tasks
var tasks = JSON.parse(localStorage.getItem("tasks")) || [];
// Same for assignments (which volunteer is doing which task)
var assignments = JSON.parse(localStorage.getItem("assignments")) || [];
// Remembers the id of the volunteer being edited (null means we are adding a new volunteer)
var editingId = null;
// FIX: remembers the running "hide message" timer so a newer message isn't hidden early by an older timer
var messageTimer = null;

// The four duty types used for the dashboard breakdown
var categories = ["Registration", "Hospitality", "Technical", "Stage"];

// Saves all four lists to the browser so data survives a page refresh
function saveData() {
  // Convert the volunteers array to text and store it under the key "volunteers"
  localStorage.setItem("volunteers", JSON.stringify(volunteers));
  // Store the events array
  localStorage.setItem("events", JSON.stringify(events));
  // Store the tasks array
  localStorage.setItem("tasks", JSON.stringify(tasks));
  // Store the assignments array
  localStorage.setItem("assignments", JSON.stringify(assignments));
}

// ---------- Helpers ----------
// Short-cut: $("abc") means document.getElementById("abc")
function $(id) { return document.getElementById(id); }

// Shows a coloured message box; type is "success" (green) or "error" (red)
function showMessage(text, type) {
  // Find the message box on the page
  var box = $("message");
  // Put the message text inside it (textContent is safe from HTML injection)
  box.textContent = text;
  // Set the CSS class so CSS makes it visible and coloured
  box.className = type;
  // FIX: cancel any earlier timer so it can't hide this newer message too soon
  clearTimeout(messageTimer);
  // After 4 seconds (4000 ms), remove the class which hides the box again
  messageTimer = setTimeout(function () { box.className = ""; }, 4000);
}

// Stops people typing HTML into the page (turns < > & into harmless text)
function clean(text) {
  // Create a temporary invisible <div>
  var div = document.createElement("div");
  // Put the text in as plain text (the browser escapes any HTML characters)
  div.textContent = text;
  // Read it back as safe HTML-escaped text
  return div.innerHTML;
}

// Finds one volunteer by id; returns null if not found
function getVolunteer(id) {
  // Loop over every volunteer
  for (var i = 0; i < volunteers.length; i++) {
    // If this volunteer's id matches, return that volunteer
    if (volunteers[i].id === id) return volunteers[i];
  }
  // Nothing matched
  return null;
}

// Finds one event by id; returns null if not found
function getEvent(id) {
  // Loop over every event
  for (var i = 0; i < events.length; i++) {
    // Return the event whose id matches
    if (events[i].id === id) return events[i];
  }
  // Nothing matched
  return null;
}

// Finds one task by id; returns null if not found
function getTask(id) {
  // Loop over every task
  for (var i = 0; i < tasks.length; i++) {
    // Return the task whose id matches
    if (tasks[i].id === id) return tasks[i];
  }
  // Nothing matched
  return null;
}

// Counts how many volunteers are assigned to a given task
function countAssigned(taskId) {
  // Start the counter at zero
  var count = 0;
  // Loop over every assignment
  for (var i = 0; i < assignments.length; i++) {
    // If this assignment belongs to the task, add one
    if (assignments[i].taskId === taskId) count++;
  }
  // Give back the total
  return count;
}

// Checks whether a specific volunteer is already assigned to a specific task
function isAssigned(volunteerId, taskId) {
  // Loop over every assignment
  for (var i = 0; i < assignments.length; i++) {
    // Both the volunteer and the task must match to count as a duplicate
    if (assignments[i].volunteerId === volunteerId && assignments[i].taskId === taskId) return true;
  }
  // No matching assignment found
  return false;
}

// ---------- Navigation ----------
// Shows one page (by name) and hides all the others
function showPage(name) {
  // Get every element that has class "page"
  var pages = document.getElementsByClassName("page");
  // Hide each of them by adding the "hidden" class
  for (var i = 0; i < pages.length; i++) pages[i].classList.add("hidden");
  // Un-hide only the page that was requested
  $(name).classList.remove("hidden");

  // Get all the tab buttons in the navigation bar
  var buttons = $("nav").getElementsByTagName("button");
  // Loop over the buttons to highlight the right one
  for (var j = 0; j < buttons.length; j++) {
    // The button whose data-page matches gets the "active" (blue) style
    if (buttons[j].getAttribute("data-page") === name) buttons[j].classList.add("active");
    // All other buttons lose the "active" style
    else buttons[j].classList.remove("active");
  }

  // Refresh the dashboard numbers when opening the dashboard
  if (name === "dashboard") showDashboard();
  // Refresh the events table when opening Events
  if (name === "events") showEvents();
  // Refresh the volunteers table when opening Volunteers
  if (name === "volunteers") showVolunteers();
  // For Tasks: refill the event drop-downs first, then redraw the table
  if (name === "tasks") { fillEventLists(); showTasks(); }
  // Refill the volunteer/task drop-downs when opening Allocation
  if (name === "allocation") fillAllocationLists();
  // Refresh the assignments table when opening Attendance
  if (name === "attendance") showAssignments();
}

// One click listener on the whole nav bar (event delegation) instead of one per button
$("nav").addEventListener("click", function (e) {
  // Read the data-page value of whatever was clicked (null if it wasn't a tab button)
  var page = e.target.getAttribute("data-page");
  // If a tab button was clicked, switch to that page
  if (page) showPage(page);
});

// ---------- Dashboard ----------
// Calculates and displays the summary tiles and the per-duty progress table
function showDashboard() {
  // Total number of assignments made so far
  var total = assignments.length;
  // Counters: completed assignments, present volunteers, total volunteer slots needed
  var completed = 0, present = 0, slots = 0;
  // Loop over all assignments
  for (var i = 0; i < assignments.length; i++) {
    // Count assignments whose progress is "Completed"
    if (assignments[i].progress === "Completed") completed++;
    // Count assignments whose volunteer is marked "Present"
    if (assignments[i].attendance === "Present") present++;
  }
  // Add up how many volunteers every task needs (Number() makes sure it's treated as a number)
  for (var t = 0; t < tasks.length; t++) slots += Number(tasks[t].needed);

  // Percentage of assignments completed (avoid dividing by zero)
  var percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  // Percentage of all required slots that have been filled (avoid dividing by zero)
  var filledPercent = slots === 0 ? 0 : Math.round((total / slots) * 100);

  // Build the six summary tiles as HTML text and put them in the stats box
  $("stats").innerHTML =
    '<div class="stat"><b>' + volunteers.length + '</b>Volunteers</div>' + // Tile: number of volunteers
    '<div class="stat"><b>' + events.length + '</b>Events</div>' + // Tile: number of events
    '<div class="stat"><b>' + tasks.length + '</b>Tasks</div>' + // Tile: number of tasks
    '<div class="stat"><b>' + filledPercent + '%</b>Slots filled</div>' + // Tile: % of slots filled
    '<div class="stat"><b>' + present + '</b>Marked present</div>' + // Tile: how many are present
    '<div class="stat"><b>' + percent + '%</b>Work completed</div>'; // Tile: % of work completed

  // Start the category table with its header row
  var html = "<tr><th>Duty</th><th>Tasks</th><th>Slots filled</th><th>Completed</th><th>Progress</th></tr>";
  // Loop over each duty type (Registration, Hospitality, ...)
  for (var c = 0; c < categories.length; c++) {
    // name = duty name; taskCount = tasks of this duty; needed = slots needed; filled = slots filled; done = completed
    var name = categories[c], taskCount = 0, needed = 0, filled = 0, done = 0;
    // Loop over all tasks to find those of this duty
    for (var k = 0; k < tasks.length; k++) {
      // If the task belongs to this duty, count it and add its needed slots
      if (tasks[k].category === name) { taskCount++; needed += Number(tasks[k].needed); }
    }
    // Loop over all assignments to see which belong to this duty
    for (var a = 0; a < assignments.length; a++) {
      // Look up the task this assignment refers to
      var task = getTask(assignments[a].taskId);
      // Only continue if the task exists and is of this duty
      if (task && task.category === name) {
        // One more slot filled for this duty
        filled++;
        // And if it's completed, count that too
        if (assignments[a].progress === "Completed") done++;
      }
    }
    // Completion percentage for this duty (avoid dividing by zero)
    var pct = filled === 0 ? 0 : Math.round((done / filled) * 100);
    // Add one table row: duty, task count, filled/needed, completed count, then a progress bar and percentage
    html += "<tr><td>" + name + "</td><td>" + taskCount + "</td><td>" + filled + " / " + needed + "</td><td>" + done +
            '</td><td><div class="bar"><div style="width:' + pct + '%"></div></div>' + pct + "%</td></tr>";
  }
  // Put the finished table HTML on the page
  $("categoryTable").innerHTML = html;
}

// ---------- Volunteers ----------
// Clears the volunteer form and switches it back to "add" mode
function resetVolunteerForm() {
  // Not editing anyone any more
  editingId = null;
  // Empty the name box
  $("vName").value = "";
  // Empty the email box
  $("vEmail").value = "";
  // Empty the phone box
  $("vPhone").value = "";
  // Set the drop-down back to "-- Select --"
  $("vPref").value = "";
  // Restore the card heading text
  $("volunteerFormTitle").textContent = "Add a volunteer";
  // Restore the save button text
  $("saveVolunteerBtn").textContent = "Save volunteer";
  // Hide the Cancel button again
  $("cancelVolunteerBtn").classList.add("hidden");
}

// Runs when "Save volunteer" is clicked
$("saveVolunteerBtn").addEventListener("click", function () {
  // Read the name and remove spaces at both ends
  var name = $("vName").value.trim();
  // Read the email, trim it, and make it lowercase so duplicates are detected regardless of case
  var email = $("vEmail").value.trim().toLowerCase();
  // Read the phone number and trim it
  var phone = $("vPhone").value.trim();
  // Read the chosen duty
  var pref = $("vPref").value;

  // Validation (each failing check shows an error and stops the function with return)
  // Name must have at least 3 characters
  if (name.length < 3) return showMessage("Name must be at least 3 characters.", "error");
  // FIX: the old check rejected valid emails such as john.smith@gmail.com (it looked at the FIRST dot).
  // This pattern means: something, then "@", then something, then ".", then something, with no spaces anywhere.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showMessage("Please enter a valid email address.", "error");
  // FIX: the old check (length 10 + isNaN) wrongly accepted "1e12345678" and "0x12345678".
  // /^\d{10}$/ means: exactly 10 characters and every one is a digit 0-9.
  if (!/^\d{10}$/.test(phone)) return showMessage("Phone number must be exactly 10 digits.", "error");
  // A duty must be chosen
  if (pref === "") return showMessage("Please choose a preferred duty.", "error");
  // Check every existing volunteer for the same email
  for (var i = 0; i < volunteers.length; i++) {
    // A match counts as a duplicate unless it's the volunteer we're currently editing
    if (volunteers[i].email === email && volunteers[i].id !== editingId) {
      return showMessage("A volunteer with this email already exists.", "error");
    }
  }

  // Adding a new volunteer (not editing)
  if (editingId === null) {
    // Create the record; Date.now() (milliseconds since 1970) serves as a unique id
    volunteers.push({ id: Date.now(), name: name, email: email, phone: phone, preference: pref });
    // Tell the user it worked
    showMessage("Volunteer added successfully.", "success");
  } else {
    // Editing: fetch the existing record
    var v = getVolunteer(editingId);
    // Overwrite its fields with the new values
    v.name = name; v.email = email; v.phone = phone; v.preference = pref;
    // Tell the user it worked
    showMessage("Volunteer updated successfully.", "success");
  }
  // Save everything to the browser
  saveData();
  // Clear the form
  resetVolunteerForm();
  // Redraw the volunteer table
  showVolunteers();
});

// Clicking "Cancel edit" simply resets the form
$("cancelVolunteerBtn").addEventListener("click", resetVolunteerForm);

// Draws the volunteer table, applying the search box and duty filter
function showVolunteers() {
  // Search text in lowercase for case-insensitive matching
  var search = $("vSearch").value.toLowerCase();
  // Chosen duty filter ("All" or a duty name)
  var filter = $("vFilter").value;
  // Start the table with its header row
  var html = "<tr><th>Name</th><th>Email</th><th>Phone</th><th>Preferred duty</th><th>Tasks</th><th>Actions</th></tr>";
  // Count of rows actually shown
  var shown = 0;
  // Loop over every volunteer
  for (var i = 0; i < volunteers.length; i++) {
    // Current volunteer
    var v = volunteers[i];
    // Does the name or email contain the search text?
    var matchSearch = v.name.toLowerCase().indexOf(search) !== -1 || v.email.indexOf(search) !== -1;
    // Does the duty match the filter?
    var matchFilter = filter === "All" || v.preference === filter;
    // Only show volunteers who pass both tests
    if (matchSearch && matchFilter) {
      // Count how many tasks this volunteer has
      var taskCount = 0;
      // Loop over all assignments
      for (var a = 0; a < assignments.length; a++) {
        // Add one for each assignment belonging to this volunteer
        if (assignments[a].volunteerId === v.id) taskCount++;
      }
      // Add a table row (clean() escapes user-typed text); the buttons call editVolunteer / deleteVolunteer with this volunteer's id
      html += "<tr><td>" + clean(v.name) + "</td><td>" + clean(v.email) + "</td><td>" + v.phone + "</td><td>" + v.preference +
              "</td><td>" + taskCount + '</td><td><button class="small" onclick="editVolunteer(' + v.id + ')">Edit</button> ' +
              '<button class="small red" onclick="deleteVolunteer(' + v.id + ')">Delete</button></td></tr>';
      // One more row displayed
      shown++;
    }
  }
  // If nothing matched, add a "No volunteers found" row spanning all 6 columns
  if (shown === 0) html += '<tr><td colspan="6" class="empty">No volunteers found.</td></tr>';
  // Put the table on the page
  $("volunteerTable").innerHTML = html;
}

// Loads a volunteer into the form for editing
function editVolunteer(id) {
  // Find the volunteer
  var v = getVolunteer(id);
  // Remember which one we're editing
  editingId = id;
  // Fill the name box
  $("vName").value = v.name;
  // Fill the email box
  $("vEmail").value = v.email;
  // Fill the phone box
  $("vPhone").value = v.phone;
  // Select the right duty
  $("vPref").value = v.preference;
  // Change heading to show we're editing
  $("volunteerFormTitle").textContent = "Edit volunteer";
  // Change button text to "Update volunteer"
  $("saveVolunteerBtn").textContent = "Update volunteer";
  // Show the Cancel button
  $("cancelVolunteerBtn").classList.remove("hidden");
  // Scroll to the top so the form is visible
  window.scrollTo(0, 0);
}

// Deletes a volunteer and all of their assignments
function deleteVolunteer(id) {
  // Ask for confirmation; stop if the user clicks Cancel
  if (!confirm("Delete this volunteer and their assignments?")) return;
  // New list that will hold everyone except the deleted volunteer
  var keep = [];
  // Copy every volunteer whose id is not the one being deleted
  for (var i = 0; i < volunteers.length; i++) if (volunteers[i].id !== id) keep.push(volunteers[i]);
  // Replace the old list
  volunteers = keep;
  // New list for the assignments we keep
  var keepA = [];
  // Keep only assignments that don't belong to the deleted volunteer
  for (var j = 0; j < assignments.length; j++) if (assignments[j].volunteerId !== id) keepA.push(assignments[j]);
  // Replace the old assignments list
  assignments = keepA;
  // FIX: if this very volunteer was open in the edit form, reset the form; otherwise saving afterwards crashed
  // with "Cannot set properties of null" because the record no longer existed.
  if (editingId === id) resetVolunteerForm();
  // Save to the browser
  saveData();
  // Redraw the table
  showVolunteers();
  // Tell the user
  showMessage("Volunteer deleted.", "success");
}

// Re-draw the table live as the user types in the search box
$("vSearch").addEventListener("input", showVolunteers);
// Re-draw the table when the duty filter changes
$("vFilter").addEventListener("change", showVolunteers);

// ---------- Events ----------
// Runs when "Save event" is clicked
$("saveEventBtn").addEventListener("click", function () {
  // Read and trim the event name
  var name = $("eName").value.trim();
  // Read the date (format YYYY-MM-DD)
  var date = $("eDate").value;
  // Read and trim the location
  var location = $("eLocation").value.trim();

  // Name must be at least 3 characters
  if (name.length < 3) return showMessage("Event name must be at least 3 characters.", "error");
  // A date must be picked (empty string means none)
  if (date === "") return showMessage("Please pick an event date.", "error");
  // Location must be at least 2 characters
  if (location.length < 2) return showMessage("Please enter the event location.", "error");
  // Check existing events for a duplicate
  for (var i = 0; i < events.length; i++) {
    // Same name (ignoring case) on the same date = duplicate
    if (events[i].name.toLowerCase() === name.toLowerCase() && events[i].date === date) {
      return showMessage("This event is already added for that date.", "error");
    }
  }

  // Add the new event with a unique id
  events.push({ id: Date.now(), name: name, date: date, location: location });
  // Save to the browser
  saveData();
  // Clear the three form fields
  $("eName").value = ""; $("eDate").value = ""; $("eLocation").value = "";
  // Redraw the event table
  showEvents();
  // Tell the user
  showMessage("Event added successfully.", "success");
});

// Draws the event table, applying the search box
function showEvents() {
  // Lowercase search text
  var search = $("eSearch").value.toLowerCase();
  // Table header row
  var html = "<tr><th>Event</th><th>Date</th><th>Location</th><th>Tasks</th><th>Volunteers assigned</th><th>Action</th></tr>";
  // Number of rows shown
  var shown = 0;
  // Loop over every event
  for (var i = 0; i < events.length; i++) {
    // Current event
    var e = events[i];
    // Show it only if the name or location contains the search text
    if (e.name.toLowerCase().indexOf(search) !== -1 || e.location.toLowerCase().indexOf(search) !== -1) {
      // Counters for this event's tasks and total assigned volunteers
      var taskCount = 0, assignedCount = 0;
      // Loop over all tasks
      for (var t = 0; t < tasks.length; t++) {
        // If the task belongs to this event
        if (tasks[t].eventId === e.id) {
          // Count the task
          taskCount++;
          // Add the volunteers assigned to that task
          assignedCount += countAssigned(tasks[t].id);
        }
      }
      // Add the table row, with a Delete button that passes this event's id
      html += "<tr><td>" + clean(e.name) + "</td><td>" + e.date + "</td><td>" + clean(e.location) + "</td><td>" + taskCount +
              "</td><td>" + assignedCount + '</td><td><button class="small red" onclick="deleteEvent(' + e.id + ')">Delete</button></td></tr>';
      // One more row shown
      shown++;
    }
  }
  // Empty-state row when nothing matches
  if (shown === 0) html += '<tr><td colspan="6" class="empty">No events yet. Add one above.</td></tr>';
  // Put the table on the page
  $("eventTable").innerHTML = html;
}

// Deletes an event plus all its tasks and their assignments
function deleteEvent(id) {
  // Confirm first
  if (!confirm("Delete this event and all its tasks and assignments?")) return;
  // New list of events to keep
  var keepEvents = [];
  // Copy all events except the deleted one
  for (var i = 0; i < events.length; i++) if (events[i].id !== id) keepEvents.push(events[i]);
  // Replace the events list
  events = keepEvents;

  // New list of tasks to keep
  var keepTasks = [];
  // Ids of tasks that are being removed (needed to remove their assignments)
  var removedTaskIds = [];
  // Go through every task
  for (var j = 0; j < tasks.length; j++) {
    // Tasks of the deleted event are recorded as removed
    if (tasks[j].eventId === id) removedTaskIds.push(tasks[j].id);
    // All other tasks are kept
    else keepTasks.push(tasks[j]);
  }
  // Replace the tasks list
  tasks = keepTasks;

  // New list of assignments to keep
  var keepA = [];
  // Go through every assignment
  for (var k = 0; k < assignments.length; k++) {
    // Keep it only if its task was NOT removed (indexOf returns -1 when not found)
    if (removedTaskIds.indexOf(assignments[k].taskId) === -1) keepA.push(assignments[k]);
  }
  // Replace the assignments list
  assignments = keepA;

  // Save to the browser
  saveData();
  // Redraw the events table
  showEvents();
  // Tell the user
  showMessage("Event deleted.", "success");
}

// Re-draw the events table live while typing in the search box
$("eSearch").addEventListener("input", showEvents);

// ---------- Tasks ----------
// Fills the event drop-downs on the Tasks page
function fillEventLists() {
  // Remember the currently chosen filter so it survives the refill ("All" if none)
  var oldFilter = $("tEventFilter").value || "All";
  // First option of the "add task" drop-down
  var formHtml = '<option value="">-- Select event --</option>';
  // First option of the filter drop-down
  var filterHtml = '<option value="All">All events</option>';
  // Add one option per event to both lists
  for (var i = 0; i < events.length; i++) {
    // Option for the form drop-down (value = event id, text = escaped event name)
    formHtml += '<option value="' + events[i].id + '">' + clean(events[i].name) + "</option>";
    // Same option for the filter drop-down
    filterHtml += '<option value="' + events[i].id + '">' + clean(events[i].name) + "</option>";
  }
  // Install the form options
  $("tEvent").innerHTML = formHtml;
  // Install the filter options
  $("tEventFilter").innerHTML = filterHtml;
  // Restore the previous filter choice
  $("tEventFilter").value = oldFilter;
  // If that choice no longer exists (e.g. event deleted) the value becomes "", so fall back to "All"
  if ($("tEventFilter").value === "") $("tEventFilter").value = "All";
}

// Runs when "Save task" is clicked
$("saveTaskBtn").addEventListener("click", function () {
  // Chosen event id as a number (0 if none chosen)
  var eventId = Number($("tEvent").value);
  // Task title, trimmed
  var title = $("tTitle").value.trim();
  // Chosen duty type
  var category = $("tCategory").value;
  // Chosen date
  var date = $("tDate").value;
  // Volunteers needed as a number (0 if empty)
  var needed = Number($("tNeeded").value);

  // Tasks need an event, so stop if there are no events at all
  if (events.length === 0) return showMessage("Add an event first, then create tasks for it.", "error");
  // An event must be selected
  if (!eventId) return showMessage("Please choose the event this task belongs to.", "error");
  // Title must be at least 3 characters
  if (title.length < 3) return showMessage("Task name must be at least 3 characters.", "error");
  // A duty must be chosen
  if (category === "") return showMessage("Please choose a duty type.", "error");
  // A date must be picked
  if (date === "") return showMessage("Please pick a date.", "error");
  // Needed must be 1-50 and a whole number (needed % 1 is non-zero for decimals like 1.5)
  if (needed < 1 || needed > 50 || needed % 1 !== 0) return showMessage("Volunteers needed must be a whole number from 1 to 50.", "error");

  // Create the task record with a unique id
  tasks.push({ id: Date.now(), eventId: eventId, title: title, category: category, date: date, needed: needed });
  // Save to the browser
  saveData();
  // Clear all the form fields
  $("tTitle").value = ""; $("tCategory").value = ""; $("tDate").value = ""; $("tNeeded").value = ""; $("tEvent").value = "";
  // Redraw the task table
  showTasks();
  // Tell the user
  showMessage("Task added successfully.", "success");
});

// Draws the task table, applying both filters
function showTasks() {
  // Chosen duty filter
  var filter = $("tFilter").value;
  // Chosen event filter (an event id as text, or "All")
  var eventFilter = $("tEventFilter").value;
  // Table header row
  var html = "<tr><th>Event</th><th>Task</th><th>Duty</th><th>Date</th><th>Filled</th><th>Status</th><th>Action</th></tr>";
  // Number of rows shown
  var shown = 0;
  // Loop over every task
  for (var i = 0; i < tasks.length; i++) {
    // Current task
    var t = tasks[i];
    // Duty filter test
    var matchDuty = filter === "All" || t.category === filter;
    // Event filter test (the id is turned into text to compare with the drop-down's text value)
    var matchEvent = eventFilter === "All" || String(t.eventId) === eventFilter;
    // Show only tasks that pass both filters
    if (matchDuty && matchEvent) {
      // Look up the task's event (for its name)
      var ev = getEvent(t.eventId);
      // How many volunteers are assigned
      var assigned = countAssigned(t.id);
      // Percentage of the needed slots filled
      var pct = Math.round((assigned / t.needed) * 100);
      // "Full" once enough volunteers are assigned, otherwise "Needs volunteers"
      var status = assigned >= t.needed ? "Full" : "Needs volunteers";
      // Build the row: event name ("-" if missing), title, duty, date, a progress bar capped at 100%, count, status, Delete button
      html += "<tr><td>" + (ev ? clean(ev.name) : "-") + "</td><td>" + clean(t.title) + "</td><td>" + t.category + "</td><td>" + t.date + "</td>" +
              '<td><div class="bar"><div style="width:' + Math.min(pct, 100) + '%"></div></div>' + assigned + " / " + t.needed + "</td>" +
              "<td>" + status + '</td><td><button class="small red" onclick="deleteTask(' + t.id + ')">Delete</button></td></tr>';
      // One more row shown
      shown++;
    }
  }
  // Empty-state row when nothing matches
  if (shown === 0) html += '<tr><td colspan="7" class="empty">No tasks to show. Add one above.</td></tr>';
  // Put the table on the page
  $("taskTable").innerHTML = html;
}

// Deletes a task and its assignments
function deleteTask(id) {
  // Confirm first
  if (!confirm("Delete this task and its assignments?")) return;
  // New list of tasks to keep
  var keep = [];
  // Copy every task except the deleted one
  for (var i = 0; i < tasks.length; i++) if (tasks[i].id !== id) keep.push(tasks[i]);
  // Replace the tasks list
  tasks = keep;
  // New list of assignments to keep
  var keepA = [];
  // Keep only assignments that don't belong to the deleted task
  for (var j = 0; j < assignments.length; j++) if (assignments[j].taskId !== id) keepA.push(assignments[j]);
  // Replace the assignments list
  assignments = keepA;
  // Save to the browser
  saveData();
  // Redraw the task table
  showTasks();
  // Tell the user
  showMessage("Task deleted.", "success");
}

// Redraw the task table when the duty filter changes
$("tFilter").addEventListener("change", showTasks);
// Redraw the task table when the event filter changes
$("tEventFilter").addEventListener("change", showTasks);

// ---------- Allocation ----------
// Fills the volunteer and task drop-downs on the Allocation page
function fillAllocationLists() {
  // First option of the volunteer list
  var vHtml = '<option value="">-- Select volunteer --</option>';
  // Add one option per volunteer, showing their preferred duty
  for (var i = 0; i < volunteers.length; i++) {
    vHtml += '<option value="' + volunteers[i].id + '">' + clean(volunteers[i].name) + " (prefers " + volunteers[i].preference + ")</option>";
  }
  // First option of the task list
  var tHtml = '<option value="">-- Select task --</option>';
  // Add one option per task
  for (var j = 0; j < tasks.length; j++) {
    // Current task
    var t = tasks[j];
    // Its event
    var ev = getEvent(t.eventId);
    // Event name, or "No event" if it was somehow lost
    var evName = ev ? ev.name : "No event";
    // Option text looks like: "Event: Task - Duty (assigned/needed)"
    tHtml += '<option value="' + t.id + '">' + clean(evName) + ": " + clean(t.title) + " - " + t.category + " (" + countAssigned(t.id) + "/" + t.needed + ")</option>";
  }
  // Install the volunteer options
  $("aVolunteer").innerHTML = vHtml;
  // Install the task options
  $("aTask").innerHTML = tHtml;
}

// Creates one assignment record
function addAssignment(volunteerId, taskId) {
  // Id = current time + random 0-999 so several created in the same millisecond (auto-assign) stay unique; starts as Pending / Assigned
  assignments.push({ id: Date.now() + Math.floor(Math.random() * 1000), volunteerId: volunteerId, taskId: taskId, attendance: "Pending", progress: "Assigned" });
}

// Runs when the "Assign" button is clicked
$("assignBtn").addEventListener("click", function () {
  // Chosen volunteer id (0 if none)
  var volunteerId = Number($("aVolunteer").value);
  // Chosen task id (0 if none)
  var taskId = Number($("aTask").value);

  // A volunteer must be selected
  if (!volunteerId) return showMessage("Please select a volunteer.", "error");
  // A task must be selected
  if (!taskId) return showMessage("Please select a task.", "error");
  // Block duplicate assignments
  if (isAssigned(volunteerId, taskId)) return showMessage("This volunteer is already assigned to that task.", "error");
  // Block assigning to a task that's already full
  if (countAssigned(taskId) >= getTask(taskId).needed) return showMessage("This task already has enough volunteers.", "error");

  // Create the assignment
  addAssignment(volunteerId, taskId);
  // Save to the browser
  saveData();
  // Refresh the drop-downs so the (assigned/needed) counts update
  fillAllocationLists();
  // Tell the user
  showMessage("Volunteer assigned successfully.", "success");
});

// Goes through every task and fills open slots with volunteers who prefer that duty
$("autoBtn").addEventListener("click", function () {
  // Counts how many new assignments are made
  var added = 0;
  // For each task...
  for (var t = 0; t < tasks.length; t++) {
    // ...look through every volunteer
    for (var v = 0; v < volunteers.length; v++) {
      // Stop looking at volunteers once this task is full
      if (countAssigned(tasks[t].id) >= tasks[t].needed) break;
      // Match if the volunteer prefers this task's duty and isn't already on the task
      if (volunteers[v].preference === tasks[t].category && !isAssigned(volunteers[v].id, tasks[t].id)) {
        // Create the assignment
        addAssignment(volunteers[v].id, tasks[t].id);
        // Count it
        added++;
      }
    }
  }
  // Save to the browser
  saveData();
  // Refresh the drop-downs
  fillAllocationLists();
  // Report: error-style message if nothing new was matched
  if (added === 0) showMessage("No new matches found. Add more volunteers or tasks.", "error");
  // Otherwise report how many were assigned
  else showMessage(added + " volunteer(s) assigned based on preference.", "success");
});

// ---------- Attendance and completion ----------
// Builds the HTML of a drop-down for one assignment field
function makeSelect(options, selected, id, field) {
  // Opening <select> tag; when changed it calls updateAssignment(id, field, newValue)
  var html = '<select onchange="updateAssignment(' + id + ", '" + field + "', this.value)\">";
  // Add each option
  for (var i = 0; i < options.length; i++) {
    // Mark the option matching the saved value as "selected"
    html += "<option" + (options[i] === selected ? " selected" : "") + ">" + options[i] + "</option>";
  }
  // Close the select tag and return the HTML
  return html + "</select>";
}

// Draws the assignments table, applying the search box and progress filter
function showAssignments() {
  // Lowercase search text
  var search = $("sSearch").value.toLowerCase();
  // Chosen progress filter
  var filter = $("sFilter").value;
  // Table header row
  var html = "<tr><th>Volunteer</th><th>Task</th><th>Duty</th><th>Attendance</th><th>Progress</th><th>Action</th></tr>";
  // Number of rows shown
  var shown = 0;
  // Loop over every assignment
  for (var i = 0; i < assignments.length; i++) {
    // Current assignment
    var a = assignments[i];
    // Its volunteer
    var v = getVolunteer(a.volunteerId);
    // Its task
    var t = getTask(a.taskId);
    // Skip broken records whose volunteer or task no longer exists
    if (!v || !t) continue;
    // Search matches the volunteer name or the task title
    var matchSearch = v.name.toLowerCase().indexOf(search) !== -1 || t.title.toLowerCase().indexOf(search) !== -1;
    // Progress filter test
    var matchFilter = filter === "All" || a.progress === filter;
    // Show only matching rows
    if (matchSearch && matchFilter) {
      // Row: volunteer, task, duty, attendance drop-down, progress drop-down, Remove button
      html += "<tr><td>" + clean(v.name) + "</td><td>" + clean(t.title) + "</td><td>" + t.category + "</td>" +
              "<td>" + makeSelect(["Pending", "Present", "Absent"], a.attendance, a.id, "attendance") + "</td>" +
              "<td>" + makeSelect(["Assigned", "In Progress", "Completed"], a.progress, a.id, "progress") + "</td>" +
              '<td><button class="small red" onclick="removeAssignment(' + a.id + ')">Remove</button></td></tr>';
      // One more row shown
      shown++;
    }
  }
  // Empty-state row when nothing matches
  if (shown === 0) html += '<tr><td colspan="6" class="empty">No assignments to show yet.</td></tr>';
  // Put the table on the page
  $("assignmentTable").innerHTML = html;
}

// Called when an attendance or progress drop-down changes
function updateAssignment(id, field, value) {
  // Find the assignment by id
  for (var i = 0; i < assignments.length; i++) {
    // Only act on the matching one
    if (assignments[i].id === id) {
      // Rule: work can only be started or completed by someone who attended
      if (field === "progress" && value !== "Assigned" && assignments[i].attendance !== "Present") {
        // Explain why the change was refused
        showMessage("Mark the volunteer as Present before changing progress.", "error");
        // Redraw so the drop-down snaps back to its real value
        showAssignments();
        // Stop without changing anything
        return;
      }
      // If the volunteer is marked Pending/Absent, any progress they had is reset
      if (field === "attendance" && value !== "Present" && assignments[i].progress !== "Assigned") {
        assignments[i].progress = "Assigned";
      }
      // Store the new value in the chosen field
      assignments[i][field] = value;
    }
  }
  // Save to the browser
  saveData();
  // Redraw the table
  showAssignments();
  // Tell the user
  showMessage("Record updated.", "success");
}

// Removes one assignment (the volunteer and task themselves stay)
function removeAssignment(id) {
  // New list of assignments to keep
  var keep = [];
  // Copy every assignment except the removed one
  for (var i = 0; i < assignments.length; i++) if (assignments[i].id !== id) keep.push(assignments[i]);
  // Replace the list
  assignments = keep;
  // Save to the browser
  saveData();
  // Redraw the table
  showAssignments();
  // Tell the user
  showMessage("Assignment removed.", "success");
}

// Redraw live while typing in the attendance search box
$("sSearch").addEventListener("input", showAssignments);
// Redraw when the progress filter changes
$("sFilter").addEventListener("change", showAssignments);

// ---------- Start ----------
// When the script loads, open the Dashboard (this also fills in its numbers)
showPage("dashboard");
