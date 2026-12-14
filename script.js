
const STORAGE_KEY = "lineplay_quest_data";

let activities = JSON.parse(
  localStorage.getItem(STORAGE_KEY) || "[]"
);

let editingId = null;

// SAVE DATA
function saveData() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(activities)
  );
  renderActivities();
}

// UNIQUE ID
function uid() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 7);
}

// ESCAPE HTML
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// PARSE EMOJI RATE
function parseEmojiRate(value) {
  const match = value.trim().match(/^(\d+)\s*(.+)$/u);

  if (!match) return null;

  const rate = Number(match[1]);
  const emojis = Array.from(match[2].trim());

  if (!rate || !emojis.length) return null;

  return { rate, emojis };
}

// OPEN FORM
function openForm(id = null) {
  editingId = id;

  const activity = activities.find(a => a.id === id);

  document.getElementById("formTitle").textContent =
    activity ? "Edit Activity ✦" : "New Activity ✦";

  document.getElementById("name").value =
    activity?.name || "";

  document.getElementById("organizer").value =
    activity?.organizer || "";

  document.getElementById("deadline").value =
    activity?.deadline || "";

  document.getElementById("late").value =
    activity?.late || "";

  document.getElementById("emojiRate").value =
    activity
      ? activity.rate + activity.emojis.join("")
      : "";

  document.getElementById("representatives").value =
    activity
      ? activity.reps.map(r => r.name).join(", ")
      : "";

  document.getElementById("modal").classList.add("show");
}

// CLOSE FORM
function closeForm() {
  document.getElementById("modal").classList.remove("show");
}

// TOAST
function toast(message) {
  const el = document.getElementById("toast");

  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => {
    el.classList.remove("show");
  }, 1800);
}

// CREATE / EDIT ACTIVITY
document.getElementById("activityForm")
  .addEventListener("submit", function(e) {

    e.preventDefault();

    const name =
      document.getElementById("name").value.trim();

    const organizer =
      document.getElementById("organizer").value.trim();

    const deadline =
      document.getElementById("deadline").value;

    const late =
      document.getElementById("late").value.trim();

    const parsed = parseEmojiRate(
      document.getElementById("emojiRate").value
    );

    if (!parsed) {
      toast("Invalid emoji rate! Example: 30🚙🍒");
      return;
    }

    const names = [
      ...new Set(
        document.getElementById("representatives")
          .value.split(",")
          .map(n => n.trim())
          .filter(Boolean)
      )
    ];

    let activity = activities.find(
      a => a.id === editingId
    );

    if (activity) {
      const oldReps = activity.reps;

      activity.name = name;
      activity.organizer = organizer;
      activity.deadline = deadline;
      activity.late = late;
      activity.rate = parsed.rate;
      activity.emojis = parsed.emojis;

      // Keep previous stamp records
      activity.reps = names.map(name => {
        return oldReps.find(r => r.name === name) || {
          id: uid(),
          name,
          counts: {}
        };
      });

    } else {

      activity = {
        id: uid(),
        name,
        organizer,
        deadline,
        late,
        rate: parsed.rate,
        emojis: parsed.emojis,

        reps: names.map(name => ({
          id: uid(),
          name,
          counts: {}
        }))
      };

      activities.unshift(activity);
    }

    saveData();
    closeForm();

    this.reset();

    toast("Activity saved successfully ✦");
  });

// FORMAT DEADLINE
function formatDate(value) {
  if (!value) return "No deadline";

  const date = new Date(value);

  if (isNaN(date)) return value;

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// TOTAL STAMPS
function getTotalStamps(activity) {
  return activity.reps.reduce((total, rep) => {
    return total +
      Object.values(rep.counts || {}).reduce(
        (sum, count) => sum + count, 0
      );
  }, 0);
}

// RENDER ACTIVITIES
function renderActivities() {

  const list = document.getElementById("activityList");

  let totalReps = 0;
  let totalStamps = 0;

  activities.forEach(activity => {
    totalReps += activity.reps.length;
    totalStamps += getTotalStamps(activity);
  });

  document.getElementById("activityCount").textContent =
    activities.length;

  document.getElementById("repCount").textContent =
    totalReps;

  document.getElementById("stampCount").textContent =
    totalStamps;

  if (!activities.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="big">🌙</div>
        <h3>Your board is waiting!</h3>
        <p>Create your first activity to get started.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = activities.map(activity => {

    const totalHearts =
      activity.rate * activity.emojis.length;

    return `
      <article class="activity-card">

        <div class="card-top">
          <div>
            <h3>${escapeHTML(activity.name)}</h3>
            <div class="organizer">
              ${activity.organizer
                ? "Organizer: " + escapeHTML(activity.organizer)
                : "No organizer"}
            </div>
          </div>

          <button class="edit-btn"
            data-edit="${activity.id}">
            ✎
          </button>
        </div>

        <div class="tags">
          <span class="tag deadline">
            ◷ ${escapeHTML(formatDate(activity.deadline))}
          </span>

          ${activity.late ? `
            <span class="tag late">
              ＋ Late ${escapeHTML(activity.late)}
            </span>
          ` : ""}
        </div>

        <div class="rate-box">

          <div class="rate-title">
            EMOJI REQUIREMENT
          </div>

          <div class="emoji-list">
            ${activity.emojis.map(emoji => `
              <div class="emoji-item">
                <strong>${escapeHTML(emoji)}</strong>
                <span>${activity.rate} ♥</span>
              </div>
            `).join("")}
          </div>

          <div class="total-hearts">
            ${activity.rate} hearts ×
            ${activity.emojis.length} emojis =
            <strong>${totalHearts} hearts</strong>
          </div>

        </div>

        <div class="rep-heading">
          <b>Your Representatives</b>
          <span>${activity.reps.length} total</span>
        </div>

        ${activity.reps.map(rep => {

          const repTotal = Object.values(
            rep.counts || {}
          ).reduce((a, b) => a + b, 0);

          return `
            <div class="rep-box">

              <div class="rep-name">
                <span>♡ ${escapeHTML(rep.name)}</span>
                <small>${repTotal} stamps</small>
              </div>

              <div class="stamp-list">

                ${activity.emojis.map(emoji => {

                  const count = rep.counts[emoji] || 0;

                  return `
                    <button
                      class="stamp-btn ${count > 0 ? "sent" : ""}"
                      data-stamp="${activity.id}|${rep.id}|${encodeURIComponent(emoji)}">

                      <span class="emoji">
                        ${escapeHTML(emoji)}
                      </span>

                      <span class="number">
                        ${count} sent
                      </span>

                      <span class="seal">
                        ${count > 0 ? "✓ SENT" : "TAP TO STAMP"}
                      </span>

                    </button>
                  `;

                }).join("")}

              </div>

              <div class="rep-footer">
                <span>Tap emoji to stamp</span>

                <button class="delete-btn"
                  data-remove-rep="${activity.id}|${rep.id}">
                  Remove
                </button>
              </div>

            </div>
          `;
        }).join("")}

        <button class="add-rep"
          data-add-rep="${activity.id}">
          ＋ Add Representative
        </button>

        <div class="card-actions">
          <button class="delete-btn"
            data-delete="${activity.id}">
            Delete Activity
          </button>
        </div>

      </article>
    `;

  }).join("");
}

// ACTIVITY BUTTON ACTIONS
document.getElementById("activityList")
  .addEventListener("click", function(e) {

    const button = e.target.closest("button");

    if (!button) return;

    // EDIT ACTIVITY
    if (button.dataset.edit) {
      openForm(button.dataset.edit);
    }

    // STAMP EMOJI
    if (button.dataset.stamp) {

      const [activityId, repId, encodedEmoji] =
        button.dataset.stamp.split("|");

      const emoji = decodeURIComponent(encodedEmoji);

      const activity = activities.find(
        a => a.id === activityId
      );

      const rep = activity?.reps.find(
        r => r.id === repId
      );

      if (rep) {

        rep.counts[emoji] =
          (rep.counts[emoji] || 0) + 1;

        saveData();

        toast(`${emoji} stamped successfully! ✦`);
      }
    }

    // DELETE ACTIVITY
    if (button.dataset.delete) {

      if (confirm("Delete this activity?")) {

        activities = activities.filter(
          a => a.id !== button.dataset.delete
        );

        saveData();
        toast("Activity deleted");
      }
    }

    // ADD REPRESENTATIVE
    if (button.dataset.addRep) {

      const name = prompt("Representative name:");

      if (name?.trim()) {

        const activity = activities.find(
          a => a.id === button.dataset.addRep
        );

        if (activity) {

          activity.reps.push({
            id: uid(),
            name: name.trim(),
            counts: {}
          });

          saveData();
          toast("Representative added!");
        }
      }
    }

    // REMOVE REPRESENTATIVE
    if (button.dataset.removeRep) {

      const [activityId, repId] =
        button.dataset.removeRep.split("|");

      const activity = activities.find(
        a => a.id === activityId
      );

      if (activity && confirm("Remove this representative?")) {

        activity.reps = activity.reps.filter(
          r => r.id !== repId
        );

        saveData();
        toast("Representative removed");
      }
    }

  });

// CLOSE MODAL WHEN CLICKING OUTSIDE
document.getElementById("modal")
  .addEventListener("click", function(e) {
    if (e.target === this) closeForm();
  });

// INITIALIZE
renderActivities();
