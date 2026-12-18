const API_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/";
const $ = (id) => document.getElementById(id);
const movieGrid = $("movieGrid");
const upcomingGrid = $("upcomingGrid");
const settingsDialog = $("settingsDialog");
const movieDialog = $("movieDialog");
let apiKey = localStorage.getItem("cineworld_tmdb_key") || "";

$("year").textContent = new Date().getFullYear();
$("settingsBtn").addEventListener("click", () => {
  $("apiKeyInput").value = apiKey;
  $("settingsStatus").textContent = "";
  settingsDialog.showModal();
});

$("saveKeyBtn").addEventListener("click", async () => {
  const value = $("apiKeyInput").value.trim();
  if (!value) {
    $("settingsStatus").textContent = "Please enter your TMDB API key.";
    return;
  }
  apiKey = value;
  localStorage.setItem("cineworld_tmdb_key", apiKey);
  $("settingsStatus").textContent = "Key saved. Loading movies…";
  try {
    await loadHome();
    settingsDialog.close();
  } catch (error) {
    $("settingsStatus").textContent = error.message;
  }
});

$("clearKeyBtn").addEventListener("click", () => {
  localStorage.removeItem("cineworld_tmdb_key");
  apiKey = "";
  $("apiKeyInput").value = "";
  $("settingsStatus").textContent = "Saved key cleared from this browser.";
  movieGrid.innerHTML = '<div class="loading">Add your TMDB API key using ⚙ to load movies.</div>';
  upcomingGrid.innerHTML = "";
});

$("searchForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = $("searchInput").value.trim();
  if (!query) return;
  if (!apiKey) return askForKey();
  $("resultsTitle").textContent = "Search Results";
  $("resultsNote").textContent = `For “${query}”`;
  movieGrid.innerHTML = '<div class="loading">Searching movies…</div>';
  try {
    const data = await api(`/search/movie?query=${encodeURIComponent(query)}&include_adult=false`);
    renderMovies(movieGrid, data.results || []);
  } catch (error) {
    showError(movieGrid, error);
  }
});

async function api(path) {
  if (!apiKey) throw new Error("Add your TMDB API key using the ⚙ button first.");
  const separator = path.includes("?") ? "&" : "?";
  const response = await fetch(`${API_BASE}${path}${separator}api_key=${encodeURIComponent(apiKey)}&language=en-US`);
  if (!response.ok) {
    if (response.status === 401) throw new Error("TMDB API key is invalid. Check your key and try again.");
    if (response.status === 429) throw new Error("TMDB request limit reached. Please try again later.");
    throw new Error(`TMDB request failed (${response.status}). Please try again.`);
  }
  return response.json();
}

async function loadHome() {
  movieGrid.innerHTML = '<div class="loading">Loading trending movies…</div>';
  upcomingGrid.innerHTML = '<div class="loading">Loading upcoming movies…</div>';
  const [trending, upcoming] = await Promise.all([
    api("/trending/movie/week"),
    api("/movie/upcoming?page=1")
  ]);
  renderMovies(movieGrid, trending.results || []);
  renderMovies(upcomingGrid, upcoming.results || []);
  $("resultsTitle").textContent = "Trending Movies";
  $("resultsNote").textContent = "Popular this week";
}

function renderMovies(container, movies) {
  if (!movies.length) {
    container.innerHTML = '<div class="empty">No movies found. Try another search.</div>';
    return;
  }
  container.innerHTML = movies.map(movie => {
    const poster = movie.poster_path ? `${IMAGE_BASE}w500${movie.poster_path}` : "";
    const title = escapeHtml(movie.title || "Untitled");
    const rating = Number(movie.vote_average || 0).toFixed(1);
    const date = movie.release_date ? movie.release_date.slice(0, 4) : "Release date N/A";
    return `<article class="movie-card" tabindex="0" role="button" aria-label="View ${title}" data-id="${movie.id}">
      <div class="poster-wrap">
        ${poster ? `<img loading="lazy" src="${poster}" alt="${title} poster">` : '<div class="loading">No poster</div>'}
        <span class="rating"><span>★</span> ${rating}</span>
      </div>
      <div class="movie-info"><h3>${title}</h3><div class="movie-meta">${escapeHtml(date)}</div></div>
    </article>`;
  }).join("");
  container.querySelectorAll(".movie-card").forEach(card => {
    const open = () => showMovie(Number(card.dataset.id));
    card.addEventListener("click", open);
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); }
    });
  });
}

async function showMovie(id) {
  $("movieDetails").innerHTML = '<div class="loading">Loading movie details…</div>';
  movieDialog.showModal();
  try {
    const movie = await api(`/movie/${id}`);
    const backdrop = movie.backdrop_path ? `${IMAGE_BASE}w1280${movie.backdrop_path}` : "";
    const genres = (movie.genres || []).map(g => g.name).join(" · ");
    const runtime = movie.runtime ? `${movie.runtime} min` : "Runtime unavailable";
    $("movieDetails").innerHTML = `
      <div class="details-hero" style="${backdrop ? `background-image:url('${backdrop}')` : ""}">
        <h2>${escapeHtml(movie.title || "Movie details")}</h2>
      </div>
      <div class="details-body">
        <div class="details-facts">★ ${Number(movie.vote_average || 0).toFixed(1)} / 10 &nbsp; · &nbsp; ${escapeHtml((movie.release_date || "Date unavailable").slice(0,10))} &nbsp; · &nbsp; ${escapeHtml(runtime)}</div>
        <div class="movie-meta">${escapeHtml(genres)}</div>
        <p>${escapeHtml(movie.overview || "No overview is available for this movie yet.")}</p>
        <div class="tmdb-credit">Movie information provided by TMDB.</div>
      </div>`;
  } catch (error) {
    $("movieDetails").innerHTML = `<div class="loading">${escapeHtml(error.message)}</div>`;
  }
}

function askForKey() {
  settingsDialog.showModal();
  $("settingsStatus").textContent = "Enter your TMDB API key to search movies.";
}

function showError(container, error) {
  container.innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

if (apiKey) {
  loadHome().catch(error => {
    showError(movieGrid, error);
    upcomingGrid.innerHTML = "";
  });
}
