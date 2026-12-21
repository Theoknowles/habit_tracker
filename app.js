const STORAGE_KEY = "daymark.entries.v1";
const ACTIVITIES_KEY = "daymark.activities.v1";
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const elements = {
  yearLabel: document.querySelector("#year-label"),
  previousYear: document.querySelector("#previous-year"),
  nextYear: document.querySelector("#next-year"),
  monthsGrid: document.querySelector("#months-grid"),
  activeDays: document.querySelector("#active-days"),
  gymVisits: document.querySelector("#gym-visits"),
  gymHours: document.querySelector("#gym-hours"),
  pagesRead: document.querySelector("#pages-read"),
  readingHours: document.querySelector("#reading-hours"),
  date: document.querySelector("#log-date"),
  title: document.querySelector("#log-title"),
  gymDone: document.querySelector("#gym-done"),
  gymMinutes: document.querySelector("#gym-minutes"),
  readingDone: document.querySelector("#reading-done"),
  readingPages: document.querySelector("#reading-pages"),
  readingMinutes: document.querySelector("#reading-minutes"),
  customActivities: document.querySelector("#custom-activities"),
  activityName: document.querySelector("#activity-name"),
  addActivityButton: document.querySelector("#add-activity-button"),
  form: document.querySelector("#log-form"),
  saveHint: document.querySelector("#save-hint"),
  toast: document.querySelector("#toast"),
  importFile: document.querySelector("#import-file"),
};

let entries = loadEntries();
let activities = loadActivities();
let selectedDate = toDateString(new Date());
let visibleYear = new Date().getFullYear();
let toastTimeout;

function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Saved data is not a valid entry collection.");
    }
    return parsed;
  } catch (error) {
    console.error("Could not load Daymark data.", error);
    window.setTimeout(() => showToast("Saved data could not be loaded. Export or restore a backup."), 0);
    return {};
  }
}

function loadActivities() {
  try {
    const raw = localStorage.getItem(ACTIVITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Saved activities are not a valid list.");
    return parsed.filter((activity) => activity && typeof activity.id === "string" && typeof activity.name === "string");
  } catch (error) {
    console.error("Could not load Daymark activities.", error);
    window.setTimeout(() => showToast("Saved activities could not be loaded."), 0);
    return [];
  }
}

function persistActivities() {
  try {
    localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(activities));
    return true;
  } catch (error) {
    console.error("Could not save Daymark activities.", error);
    showToast("Couldn’t save. Check your device storage.");
    return false;
  }
}

function persistEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch (error) {
    console.error("Could not save Daymark data.", error);
    showToast("Couldn’t save. Check your device storage.");
    return false;
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 2600);
}

function getEntry(date) {
  const entry = entries[date];
  if (!entry || typeof entry !== "object") return null;
  return entry;
}

function render() {
  elements.yearLabel.textContent = String(visibleYear);
  renderStats();
  renderCalendar();
  renderLogForm();
}

function renderStats() {
  const yearEntries = Object.entries(entries).filter(([date]) => date.startsWith(`${visibleYear}-`));
  let activeDays = 0;
  let gymVisits = 0;
  let gymMinutes = 0;
  let pages = 0;
  let readingMinutes = 0;

  for (const [, entry] of yearEntries) {
    if (!entry || typeof entry !== "object") continue;
    const gym = entry.gym && typeof entry.gym === "object" ? entry.gym : {};
    const reading = entry.reading && typeof entry.reading === "object" ? entry.reading : {};
    const didGym = gym.done === true;
    const didRead = reading.done === true;
    const custom = entry.customActivities && typeof entry.customActivities === "object" ? entry.customActivities : {};
    if (didGym || didRead || activities.some(({ id }) => custom[id] === true)) activeDays += 1;
    if (didGym) gymVisits += 1;
    if (didGym) gymMinutes += validTotal(gym.minutes);
    if (didRead) {
      pages += validTotal(reading.pages);
      readingMinutes += validTotal(reading.minutes);
    }
  }

  elements.activeDays.textContent = String(activeDays);
  elements.gymVisits.textContent = String(gymVisits);
  elements.gymHours.textContent = formatHours(gymMinutes);
  elements.pagesRead.textContent = pages.toLocaleString();
  elements.readingHours.textContent = formatHours(readingMinutes);
}

function validTotal(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function formatHours(minutes) {
  const hours = minutes / 60;
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

function renderCalendar() {
  elements.monthsGrid.replaceChildren();
  for (let month = 0; month < 12; month += 1) {
    const card = document.createElement("article");
    card.className = "month-card";
    const title = document.createElement("h3");
    title.className = "month-title";
    title.textContent = MONTHS[month];
    card.append(title);

    const weekdays = document.createElement("div");
    weekdays.className = "weekday-row";
    for (const day of WEEKDAYS) {
      const label = document.createElement("span");
      label.textContent = day;
      weekdays.append(label);
    }
    card.append(weekdays);

    const daysGrid = document.createElement("div");
    daysGrid.className = "days-grid";
    const firstWeekday = new Date(visibleYear, month, 1).getDay();
    const daysInMonth = new Date(visibleYear, month + 1, 0).getDate();
    for (let blank = 0; blank < firstWeekday; blank += 1) {
      const empty = document.createElement("span");
      empty.className = "day-empty";
      empty.setAttribute("aria-hidden", "true");
      daysGrid.append(empty);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${visibleYear}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const entry = getEntry(date);
      const didGym = entry?.gym?.done === true;
      const didRead = entry?.reading?.done === true;
      const custom = entry?.customActivities && typeof entry.customActivities === "object" ? entry.customActivities : {};
      const didCustom = activities.some(({ id }) => custom[id] === true);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day-cell";
      button.textContent = String(day);
      const customNames = activities.filter(({ id }) => custom[id] === true).map(({ name }) => name);
      button.setAttribute("aria-label", `${MONTHS[month]} ${day}, ${visibleYear}${daySummary(didGym, didRead, customNames)}`);
      button.title = `${MONTHS[month]} ${day}`;
      if (didGym && didRead) button.classList.add("is-both");
      else if (didGym) button.classList.add("is-gym");
      else if (didRead) button.classList.add("is-reading");
      else if (didCustom) button.classList.add("is-custom");
      if (date === toDateString(new Date())) button.classList.add("is-today");
      if (date === selectedDate) button.classList.add("is-selected");
      button.addEventListener("click", () => selectDate(date));
      daysGrid.append(button);
    }
    card.append(daysGrid);
    elements.monthsGrid.append(card);
  }
}

function daySummary(didGym, didRead, customNames) {
  const completed = [didGym && "gym", didRead && "reading", ...customNames].filter(Boolean);
  return completed.length ? `, ${completed.join(", ")}` : "";
}

function selectDate(date) {
  selectedDate = date;
  visibleYear = Number(date.slice(0, 4));
  render();
  if (window.matchMedia("(max-width: 700px)").matches) {
    document.querySelector("#daily-log").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function renderLogForm() {
  elements.date.value = selectedDate;
  const entry = getEntry(selectedDate);
  const gym = entry?.gym && typeof entry.gym === "object" ? entry.gym : {};
  const reading = entry?.reading && typeof entry.reading === "object" ? entry.reading : {};
  elements.gymDone.checked = gym.done === true;
  elements.gymMinutes.value = gym.minutes ? String(gym.minutes) : "";
  elements.readingDone.checked = reading.done === true;
  elements.readingPages.value = reading.pages ? String(reading.pages) : "";
  elements.readingMinutes.value = reading.minutes ? String(reading.minutes) : "";
  renderCustomActivities(entry);
  const date = new Date(`${selectedDate}T12:00:00`);
  const isToday = selectedDate === toDateString(new Date());
  elements.title.textContent = isToday ? "Make today count." : date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + ".";
  elements.saveHint.textContent = entry ? "Update this day’s check-in." : "Your check-ins are saved on this device.";
}

function renderCustomActivities(entry) {
  elements.customActivities.replaceChildren();
  for (const activity of activities) {
    const row = document.createElement("div");
    row.className = "habit-row custom-habit-row";
    const label = document.createElement("label");
    label.className = "habit-toggle";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = entry?.customActivities?.[activity.id] === true;
    const check = document.createElement("span");
    check.className = "custom-check";
    check.setAttribute("aria-hidden", "true");
    check.innerHTML = '<svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg>';
    const symbol = document.createElement("span");
    symbol.className = "habit-symbol custom-symbol";
    symbol.textContent = "+";
    const name = document.createElement("span");
    name.className = "habit-name";
    name.textContent = activity.name;
    label.append(checkbox, check, symbol, name);
    row.append(label);
    elements.customActivities.append(row);
  }
}

function addActivity() {
  const name = elements.activityName.value.trim();
  if (!name) {
    elements.activityName.focus();
    return;
  }
  if (activities.some((activity) => activity.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showToast("That activity already exists.");
    elements.activityName.focus();
    return;
  }
  const activity = { id: `activity-${crypto.randomUUID()}`, name };
  activities = [...activities, activity];
  if (!persistActivities()) {
    activities = activities.filter(({ id }) => id !== activity.id);
    return;
  }
  elements.activityName.value = "";
  render();
  elements.activityName.focus();
  showToast(`${name} added.`);
}

function changeYear(offset) {
  visibleYear += offset;
  const [, month, day] = selectedDate.split("-").map(Number);
  const dayInNewMonth = Math.min(day, new Date(visibleYear, month, 0).getDate());
  selectedDate = `${visibleYear}-${String(month).padStart(2, "0")}-${String(dayInNewMonth).padStart(2, "0")}`;
  render();
}

elements.previousYear.addEventListener("click", () => changeYear(-1));
elements.nextYear.addEventListener("click", () => changeYear(1));
elements.addActivityButton.addEventListener("click", addActivity);
elements.activityName.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addActivity();
  }
});

elements.date.addEventListener("change", () => {
  if (!elements.date.value) return;
  selectDate(elements.date.value);
});

document.querySelector("#today-button").addEventListener("click", () => {
  selectDate(toDateString(new Date()));
  document.querySelector("#daily-log").scrollIntoView({ behavior: "smooth", block: "start" });
});

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!elements.form.reportValidity()) return;

  const gymMinutes = Number(elements.gymMinutes.value || 0);
  const readingPages = Number(elements.readingPages.value || 0);
  const readingMinutes = Number(elements.readingMinutes.value || 0);
  if (![gymMinutes, readingPages, readingMinutes].every(Number.isFinite)) {
    showToast("Please enter valid numbers.");
    return;
  }

  const entry = {
    gym: { done: elements.gymDone.checked, minutes: gymMinutes },
    reading: { done: elements.readingDone.checked, pages: readingPages, minutes: readingMinutes },
    customActivities: Object.fromEntries(
      [...elements.customActivities.querySelectorAll("input[type=checkbox]")]
        .map((checkbox, index) => [activities[index].id, checkbox.checked]),
    ),
  };
  if (!entry.gym.done && !entry.reading.done && !Object.values(entry.customActivities).some(Boolean)) {
    delete entries[selectedDate];
  } else {
    entries[selectedDate] = entry;
  }
  if (persistEntries()) {
    render();
    showToast("Check-in saved. Nice work showing up.");
  }
});

document.querySelector("#export-button").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ version: 2, entries, activities }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `daymark-backup-${toDateString(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Your backup is ready to download.");
});

document.querySelector("#import-button").addEventListener("click", () => elements.importFile.click());

elements.importFile.addEventListener("change", async () => {
  const [file] = elements.importFile.files || [];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    const importedEntries = imported?.version === 1 || imported?.version === 2 ? imported.entries : imported;
    const importedActivities = imported?.version === 2 && Array.isArray(imported.activities)
      ? imported.activities.filter((activity) => activity && typeof activity.id === "string" && typeof activity.name === "string")
      : activities;
    if (!importedEntries || typeof importedEntries !== "object" || Array.isArray(importedEntries)) {
      throw new Error("The backup does not contain valid entries.");
    }
    const validDate = /^\d{4}-\d{2}-\d{2}$/;
    for (const [date, entry] of Object.entries(importedEntries)) {
      if (!validDate.test(date) || !entry || typeof entry !== "object" || Array.isArray(entry)) {
        throw new Error("The backup contains an invalid day entry.");
      }
    }
    if (!window.confirm("Import this backup? It will replace the check-ins on this device.")) return;
    const previousEntries = entries;
    const previousActivities = activities;
    entries = importedEntries;
    activities = importedActivities;
    if (!persistEntries() || !persistActivities()) {
      entries = previousEntries;
      activities = previousActivities;
      return;
    }
    render();
    showToast("Backup imported.");
  } catch (error) {
    console.error("Could not import Daymark data.", error);
    showToast("That file doesn’t look like a Daymark backup.");
  } finally {
    elements.importFile.value = "";
  }
});

if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Could not register the offline app worker.", error);
    });
  });
}

render();
