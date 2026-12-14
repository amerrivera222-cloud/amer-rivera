const C = window.CONFIG;
const $ = (selector) => document.querySelector(selector);

const configured = C.supabaseUrl && !C.supabaseUrl.includes("YOUR-PROJECT");
const sb = configured ? supabase.createClient(C.supabaseUrl, C.supabaseAnonKey) : null;

const loginSection = $("#loginSection");
const adminSection = $("#adminSection");
const signOutButton = $("#signOutButton");
const travelForm = $("#travelForm");
const submitTravelButton = travelForm.querySelector('button[type="submit"]');
const cancelEditButton = $("#cancelEditButton");
let travelRecords = [];
let editingTravelId = null;
let travelsLoaded = false;
let isSavingTravel = false;

function updateTravelFormState() {
  const atLimit = travelRecords.length >= 2;
  submitTravelButton.disabled = isSavingTravel || (!editingTravelId && (!travelsLoaded || atLimit));
  $("#travelLimitNotice").textContent = !travelsLoaded
    ? "Loading existing travels…"
    : editingTravelId
      ? "Editing a travel entry."
      : atLimit
        ? "The portfolio shows up to two places. Delete one before adding another."
        : "You can add up to two places.";
}

function resetTravelForm() {
  travelForm.reset();
  editingTravelId = null;
  cancelEditButton.hidden = true;
  submitTravelButton.textContent = "Add travel";
  updateTravelFormState();
}

function setSignedIn(session) {
  loginSection.hidden = Boolean(session);
  adminSection.hidden = !session;
  signOutButton.hidden = !session;
  if (session) loadTravels();
}

async function loadSession() {
  if (!sb) {
    $("#loginStatus").textContent = "Add your Supabase keys in js/config.js.";
    return;
  }
  const { data: { session } } = await sb.auth.getSession();
  setSignedIn(session);
}

$("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!sb) {
    $("#loginStatus").textContent = "Supabase is not configured yet.";
    return;
  }

  const form = event.currentTarget;
  const status = $("#loginStatus");
  status.textContent = "Signing in…";

  const { data, error } = await sb.auth.signInWithPassword({
    email: form.email.value.trim(),
    password: form.password.value,
  });

  if (error) {
    status.textContent = error.message;
    return;
  }

  form.reset();
  status.textContent = "";
  setSignedIn(data.session);
});

signOutButton.addEventListener("click", async () => {
  if (!sb) return;
  await sb.auth.signOut();
  setSignedIn(null);
});

travelForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!sb) {
    $("#travelStatus").textContent = "Supabase is not configured yet.";
    return;
  }

  if (!travelForm.checkValidity()) {
    $("#travelStatus").textContent = "Please complete the required fields.";
    return;
  }

  if (!editingTravelId && (!travelsLoaded || travelRecords.length >= 2)) {
    updateTravelFormState();
    return;
  }

  const status = $("#travelStatus");
  const isEditing = Boolean(editingTravelId);
  const travel = {
    title: travelForm.title.value.trim(),
    location: travelForm.location.value.trim() || null,
    description: travelForm.description.value.trim() || null,
    image_url: travelForm.image_url.value.trim() || null,
    visited_on: travelForm.visited_on.value || null,
  };
  isSavingTravel = true;
  submitTravelButton.textContent = isEditing ? "Saving changes…" : "Adding travel…";
  updateTravelFormState();

  const result = isEditing
    ? await sb.from("travels").update(travel).eq("id", editingTravelId)
    : await sb.from("travels").insert(travel);

  if (result.error) {
    isSavingTravel = false;
    submitTravelButton.textContent = isEditing ? "Save changes" : "Add travel";
    updateTravelFormState();
    status.textContent = result.error.message;
    console.error(result.error);
    return;
  }

  isSavingTravel = false;
  resetTravelForm();
  status.textContent = isEditing ? "Travel updated." : "Travel added.";
  await loadTravels();
});

cancelEditButton.addEventListener("click", () => {
  resetTravelForm();
  $("#travelStatus").textContent = "";
});

async function loadTravels() {
  const container = $("#adminTravels");
  container.textContent = "Loading travels…";
  travelsLoaded = false;
  updateTravelFormState();

  const { data, error } = await sb
    .from("travels")
    .select("id,title,location,description,image_url,visited_on")
    .order("visited_on", { ascending: false });

  if (error) {
    container.textContent = "Could not load travels.";
    $("#travelLimitNotice").textContent = "Could not check the travel count. Reload the page to try again.";
    console.error(error);
    return;
  }

  travelRecords = data;
  travelsLoaded = true;
  updateTravelFormState();

  if (!data.length) {
    container.innerHTML = '<p class="muted">No travels yet.</p>';
    return;
  }

  container.replaceChildren(...data.map(createTravelRow));
}

function createTravelRow(travel) {
  const row = document.createElement("article");
  row.className = "admin-travel";

  if (travel.image_url) {
    const image = document.createElement("img");
    image.src = travel.image_url;
    image.alt = travel.title;
    row.append(image);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "muted";
    placeholder.textContent = "No image";
    row.append(placeholder);
  }

  const details = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = travel.title;
  const meta = document.createElement("p");
  meta.textContent = [
    travel.location,
    travel.visited_on
      ? new Date(`${travel.visited_on}T00:00:00`).toLocaleDateString(undefined, {
          year: "numeric",
          month: "long",
        })
      : "",
  ].filter(Boolean).join(" · ");
  details.append(title, meta);

  const actions = document.createElement("div");
  actions.className = "admin-travel-actions";
  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "edit-button";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", () => editTravel(travel));
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.textContent = "Delete";
  removeButton.addEventListener("click", () => deleteTravel(travel));

  actions.append(editButton, removeButton);
  row.append(details, actions);
  return row;
}

function editTravel(travel) {
  editingTravelId = travel.id;
  travelForm.title.value = travel.title;
  travelForm.location.value = travel.location || "";
  travelForm.description.value = travel.description || "";
  travelForm.image_url.value = travel.image_url || "";
  travelForm.visited_on.value = travel.visited_on || "";
  cancelEditButton.hidden = false;
  submitTravelButton.textContent = "Save changes";
  updateTravelFormState();
  $("#travelStatus").textContent = `Editing "${travel.title}".`;
  travelForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteTravel(travel) {
  if (!window.confirm(`Delete "${travel.title}"?`)) return;
  const { error } = await sb.from("travels").delete().eq("id", travel.id);
  if (error) {
    alert(error.message);
    console.error(error);
    return;
  }
  if (editingTravelId === travel.id) {
    resetTravelForm();
  }
  await loadTravels();
}

sb?.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN" || event === "SIGNED_OUT") setSignedIn(session);
});

loadSession();
