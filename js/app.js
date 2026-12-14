const C = window.CONFIG;
const $ = (s) => document.querySelector(s);

const revealObserver = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  || !("IntersectionObserver" in window)
  ? null
  : new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.dataset.revealFrom = scrollDirection === "down" ? "below" : "above";
          entry.target.classList.add("is-visible");
        } else {
          entry.target.classList.remove("is-visible");
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });

let lastScrollY = window.scrollY;
let scrollDirection = "down";
if (revealObserver) {
  window.addEventListener("scroll", () => {
    const currentScrollY = window.scrollY;
    if (currentScrollY !== lastScrollY) {
      scrollDirection = currentScrollY > lastScrollY ? "down" : "up";
      lastScrollY = currentScrollY;
    }
  }, { passive: true });
}

function revealOnScroll(element) {
  if (!revealObserver) return;
  element.classList.add("scroll-reveal");
  revealObserver.observe(element);
}

document.querySelectorAll(
  ".travels-section .section-heading, .about-section h2, .about-description p, .contact-intro, .contact-form"
).forEach(revealOnScroll);

// Personalize
document.title = `${C.name} | Portfolio`;
["#brandName", "#footName"].forEach((s) => ($(s).textContent = C.name));
const heroName = $("#heroName");
const nameParts = C.name.trim().split(/\s+/);
if (nameParts.length > 1) {
  heroName.replaceChildren(
    document.createTextNode(nameParts.shift()),
    document.createElement("br"),
    document.createTextNode(nameParts.join(" "))
  );
} else {
  heroName.textContent = C.name;
}
$("#aboutText").replaceChildren(...C.about.split(/\n\s*\n/).map((text) => {
  const paragraph = document.createElement("p");
  paragraph.textContent = text.trim();
  return paragraph;
}).filter((paragraph) => paragraph.textContent));
if (C.profileImage) {
  $("#profilePortrait").src = C.profileImage;
  $("#profilePortrait").alt = `${C.name} portrait`;
}

const configured = C.supabaseUrl && !C.supabaseUrl.includes("YOUR-PROJECT");
const sb = configured ? supabase.createClient(C.supabaseUrl, C.supabaseAnonKey) : null;

// Travels
const previewTravels = [
  {
    title: "Island Hopping",
    location: "Palawan, Philippines",
    description: "Clear water, limestone cliffs, and a day out among the islands.",
    image_url: "https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=1000&q=85",
    visited_on: "2025-03-01",
  },
  {
    title: "Mountain Sunrise",
    location: "Mt. Pulag, Philippines",
    description: "An early climb rewarded with cool air and a sea of clouds.",
    image_url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1000&q=85",
    visited_on: "2024-11-01",
  },
];

async function loadTravels() {
  const list = $("#travels");
  if (!sb) {
    renderTravels(previewTravels);
    return;
  }
  const { data, error } = await sb.from("travels")
    .select("*")
    .order("visited_on", { ascending: false })
    .limit(2);
  if (error) {
    const message = document.createElement("li");
    message.className = "empty-state";
    message.textContent = `Could not load travels: ${error.message}`;
    list.replaceChildren(message);
    console.error(error);
    return;
  }
  if (!data.length) { list.innerHTML = '<li class="empty-state">No travels yet.</li>'; return; }
  renderTravels(data);
}

function renderTravels(travels) {
  const list = $("#travels");
  list.replaceChildren(...travels.slice(0, 2).map((t) => {
    const li = document.createElement("li");
    li.className = "travel-card";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "travel-card-button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", `View details for ${t.title}`);
    button.addEventListener("click", () => showTravelDetails(t));

    if (t.image_url) {
      const photo = document.createElement("span");
      photo.className = "travel-photo";
      const img = document.createElement("img");
      img.src = t.image_url; img.alt = ""; img.loading = "lazy";
      photo.append(img);
      button.append(photo);
    }
    const details = document.createElement("span");
    details.className = "travel-details";
    const body = document.createElement("span");
    const title = document.createElement("span");
    title.className = "travel-title";
    title.textContent = t.title;
    const meta = document.createElement("span");
    meta.className = "travel-meta";
    meta.textContent = t.location || "";
    body.append(title, meta);
    const year = document.createElement("span");
    year.className = "travel-year";
    year.textContent = t.visited_on ? `${new Date(`${t.visited_on}T00:00:00`).getFullYear()}/` : "";
    details.append(body, year);
    button.append(details);
    li.append(button);
    revealOnScroll(li);
    return li;
  }));
}

function formatTravelMeta(travel) {
  const date = travel.visited_on
    ? new Date(`${travel.visited_on}T00:00:00`).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
      })
    : "";
  return [travel.location, date].filter(Boolean).join(" · ");
}

function showTravelDetails(travel) {
  const content = $("#travelDialogContent");
  const article = document.createElement("article");

  if (travel.image_url) {
    const image = document.createElement("img");
    image.className = "travel-dialog-image";
    image.src = travel.image_url;
    image.alt = travel.title;
    article.append(image);
  }

  const body = document.createElement("div");
  body.className = "travel-dialog-body";
  const title = document.createElement("h2");
  title.id = "travelDialogTitle";
  title.textContent = travel.title;
  const meta = document.createElement("p");
  meta.className = "travel-dialog-meta";
  meta.textContent = formatTravelMeta(travel);
  const description = document.createElement("p");
  description.className = "travel-dialog-description";
  description.textContent = travel.description || "No description has been added for this trip yet.";
  body.append(title, meta, description);
  article.append(body);
  content.replaceChildren(article);
  $("#travelDialog").showModal();
}

$("#closeTravelDialog").addEventListener("click", () => $("#travelDialog").close());
$("#travelDialog").addEventListener("click", (event) => {
  if (event.target === $("#travelDialog")) $("#travelDialog").close();
});

// Contact form
$("#contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, status = $("#formStatus");
  if (f.website.value) return; // honeypot
  if (!f.checkValidity()) { status.textContent = "Please fill in all fields with a valid email."; return; }
  if (!sb) { status.textContent = "Supabase is not configured yet."; return; }
  status.textContent = "Sending…";
  const { error } = await sb.from("messages").insert({
    name: f.name.value.trim(), email: f.email.value.trim(), message: f.message.value.trim(),
  });
  if (error) { status.textContent = "Something went wrong. Please try again."; console.error(error); return; }
  f.reset(); status.textContent = "Thanks! Your message was sent.";
});

loadTravels();
