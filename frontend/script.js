// Simple variables
const API_KEY = "f1d652eadae3a9237fb953b07036b122";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";

let allMovies = [];
let currentSection = 'trending';
let searchTimeout;

// Get elements
const moviesGrid = document.getElementById('moviesGrid');
const sectionTitle = document.getElementById('sectionTitle');
const modal = document.getElementById('modal');
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
const loading = document.getElementById('loading');
const noResults = document.getElementById('noResults');

// Simple functions for local storage
function getFavourites() {
  try {
    const saved = localStorage.getItem('favourites');
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.log('Error getting favourites:', error);
    return [];
  }
}

function saveFavourites(movies) {
  try {
    localStorage.setItem('favourites', JSON.stringify(movies));
  } catch (error) {
    console.log('Error saving favourites:', error);
  }
}

function getWatchLater() {
  try {
    const saved = localStorage.getItem('watchlater');
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.log('Error getting watch later:', error);
    return [];
  }
}

function saveWatchLater(movies) {
  try {
    localStorage.setItem('watchlater', JSON.stringify(movies));
  } catch (error) {
    console.log('Error saving watch later:', error);
  }
}

// Show/hide loading
function showLoading() {
  if (loading) loading.style.display = 'block';
  if (moviesGrid) moviesGrid.style.display = 'none';
  if (noResults) noResults.style.display = 'none';
}

function hideLoading() {
  if (loading) loading.style.display = 'none';
  if (moviesGrid) moviesGrid.style.display = 'grid';
}

// Load trending movies
function loadTrending() {
  showLoading();
  
  fetch(`https://api.themoviedb.org/3/trending/movie/week?api_key=${API_KEY}`)
    .then(response => {
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.json();
    })
    .then(data => {
      allMovies = data.results || [];
      displayMovies(allMovies);
      hideLoading();
    })
    .catch(error => {
      console.log('Error loading trending movies:', error);
      hideLoading();
      showNoResults('Failed to load movies. Please check your internet connection.');
    });
}

// Search movies
function searchMovies(query) {
  if (!query || !query.trim()) {
    if (currentSection === 'trending') {
      displayMovies(allMovies);
    } else if (currentSection === 'favourites') {
      displayMovies(getFavourites());
    } else if (currentSection === 'watchlater') {
      displayMovies(getWatchLater());
    }
    return;
  }

  showLoading();
  
  fetch(`https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`)
    .then(response => {
      if (!response.ok) {
        throw new Error('Search request failed');
      }
      return response.json();
    })
    .then(data => {
      const results = data.results || [];
      displayMovies(results);
      hideLoading();
      if (results.length === 0) {
        showNoResults('No movies found for "' + query + '"');
      }
    })
    .catch(error => {
      console.log('Error searching movies:', error);
      hideLoading();
      showNoResults('Search failed. Please try again.');
    });
}

// Display movies
function displayMovies(movies) {
  if (!moviesGrid) return;
  
  moviesGrid.innerHTML = '';
  if (noResults) noResults.style.display = 'none';
  
  if (!movies || movies.length === 0) {
    showNoResults('No movies to display');
    return;
  }

  moviesGrid.style.display = 'grid';
  
  movies.forEach(movie => {
    if (!movie.poster_path) return;
    
    const favourites = getFavourites();
    const watchLater = getWatchLater();
    const isFavourite = favourites.some(fav => fav.id === movie.id);
    const isWatchLater = watchLater.some(watch => watch.id === movie.id);
    
    const movieCard = document.createElement('div');
    movieCard.className = 'movie-card';
    movieCard.innerHTML = `
      <img src="${IMAGE_URL + movie.poster_path}" alt="${movie.title}" onclick="openModal(${movie.id})">
      <div class="movie-info">
        <div class="movie-title">${movie.title}</div>
        <div class="movie-buttons">
          <button class="${isFavourite ? 'btn btn-primary' : 'btn btn-secondary'}" onclick="toggleFavourite(${movie.id})">
            ${isFavourite ? 'Favourited' : 'Favourite'}
          </button>
          <button class="${isWatchLater ? 'btn btn-primary' : 'btn btn-secondary'}" onclick="toggleWatchLater(${movie.id})">
            ${isWatchLater ? 'Added' : 'Watch Later'}
          </button>
        </div>
      </div>
    `;
    moviesGrid.appendChild(movieCard);
  });
}

// Show no results
function showNoResults(message) {
  if (noResults) {
    noResults.style.display = 'block';
    const messageElement = noResults.querySelector('p');
    if (messageElement) {
      messageElement.textContent = message;
    }
  }
  if (moviesGrid) {
    moviesGrid.style.display = 'none';
  }
}

// Toggle favourite
function toggleFavourite(movieId) {
  fetch(`https://api.themoviedb.org/3/movie/${movieId}?api_key=${API_KEY}`)
    .then(response => {
      if (!response.ok) {
        throw new Error('Failed to get movie details');
      }
      return response.json();
    })
    .then(movie => {
      let favourites = getFavourites();
      const exists = favourites.find(fav => fav.id === movie.id);
      
      if (exists) {
        favourites = favourites.filter(fav => fav.id !== movie.id);
        alert('Removed from favourites');
      } else {
        favourites.push(movie);
        alert('Added to favourites');
      }
      
      saveFavourites(favourites);
      
      // Refresh current view
      if (currentSection === 'favourites') {
        displayMovies(favourites);
      } else {
        updateButtonStates();
      }
    })
    .catch(error => {
      console.log('Error toggling favourite:', error);
      alert('Error updating favourites. Please try again.');
    });
}

// Toggle watch later
function toggleWatchLater(movieId) {
  fetch(`https://api.themoviedb.org/3/movie/${movieId}?api_key=${API_KEY}`)
    .then(response => {
      if (!response.ok) {
        throw new Error('Failed to get movie details');
      }
      return response.json();
    })
    .then(movie => {
      let watchLater = getWatchLater();
      const exists = watchLater.find(watch => watch.id === movie.id);
      
      if (exists) {
        watchLater = watchLater.filter(watch => watch.id !== movie.id);
        alert('Removed from watch later');
      } else {
        watchLater.push(movie);
        alert('Added to watch later');
      }
      
      saveWatchLater(watchLater);
      
      // Refresh current view
      if (currentSection === 'watchlater') {
        displayMovies(watchLater);
      } else {
        updateButtonStates();
      }
    })
    .catch(error => {
      console.log('Error toggling watch later:', error);
      alert('Error updating watch later. Please try again.');
    });
}

// Update button states
function updateButtonStates() {
  const favourites = getFavourites();
  const watchLater = getWatchLater();
  
  const buttons = document.querySelectorAll('.movie-buttons button');
  buttons.forEach(button => {
    const onclick = button.getAttribute('onclick');
    if (onclick && onclick.includes('toggleFavourite')) {
      const match = onclick.match(/\d+/);
      if (match) {
        const movieId = parseInt(match[0]);
        const isFavourite = favourites.some(fav => fav.id === movieId);
        button.className = isFavourite ? 'btn btn-primary' : 'btn btn-secondary';
        button.textContent = isFavourite ? 'Favourited' : 'Favourite';
      }
    } else if (onclick && onclick.includes('toggleWatchLater')) {
      const match = onclick.match(/\d+/);
      if (match) {
        const movieId = parseInt(match[0]);
        const isWatchLater = watchLater.some(watch => watch.id === movieId);
        button.className = isWatchLater ? 'btn btn-primary' : 'btn btn-secondary';
        button.textContent = isWatchLater ? 'Added' : 'Watch Later';
      }
    }
  });
}

// Show section
function showSection(section) {
  currentSection = section;
  
  // Update active nav item
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.classList.remove('active');
  });
  
  // Find the clicked nav item and make it active
  const clickedItem = event ? event.target : null;
  if (clickedItem && clickedItem.classList.contains('nav-item')) {
    clickedItem.classList.add('active');
  }
  
  // Clear search
  if (searchInput) searchInput.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  
  if (section === 'trending') {
    if (sectionTitle) sectionTitle.textContent = 'Trending Movies';
    loadTrending();
  } else if (section === 'favourites') {
    if (sectionTitle) sectionTitle.textContent = 'Your Favourites';
    displayMovies(getFavourites());
  } else if (section === 'watchlater') {
    if (sectionTitle) sectionTitle.textContent = 'Watch Later';
    displayMovies(getWatchLater());
  }
}

// Open modal
function openModal(movieId) {
  fetch(`https://api.themoviedb.org/3/movie/${movieId}?api_key=${API_KEY}`)
    .then(response => {
      if (!response.ok) {
        throw new Error('Failed to get movie details');
      }
      return response.json();
    })
    .then(movie => {
      const modalTitle = document.getElementById('modalTitle');
      const modalDescription = document.getElementById('modalDescription');
      
      if (modalTitle) modalTitle.textContent = movie.title;
      if (modalDescription) modalDescription.textContent = movie.overview;
      
      // Get trailer
      fetch(`https://api.themoviedb.org/3/movie/${movieId}/videos?api_key=${API_KEY}`)
        .then(response => response.json())
        .then(data => {
          const trailer = data.results ? data.results.find(video => video.type === 'Trailer') : null;
          const trailerLink = document.getElementById('trailerLink');
          if (trailerLink) {
            if (trailer) {
              trailerLink.href = `https://www.youtube.com/watch?v=${trailer.key}`;
              trailerLink.style.display = 'inline-block';
            } else {
              trailerLink.style.display = 'none';
            }
          }
        })
        .catch(error => {
          console.log('Error getting trailer:', error);
          const trailerLink = document.getElementById('trailerLink');
          if (trailerLink) trailerLink.style.display = 'none';
        });
    })
    .catch(error => {
      console.log('Error opening modal:', error);
      alert('Error loading movie details');
    });
  
  if (modal) modal.style.display = 'block';
}

// Close modal
function closeModal() {
  if (modal) modal.style.display = 'none';
}

// Clear search
function clearSearch() {
  if (searchInput) searchInput.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  searchMovies('');
}

// Toggle theme
function toggleTheme() {
  document.body.classList.toggle('light');
  const theme = document.body.classList.contains('light') ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', theme);
  } catch (error) {
    console.log('Error saving theme:', error);
  }
}

// Add logout button
function addLogoutButton() {
  const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
  const sidebar = document.querySelector('.sidebar');
  
  if (sidebar && user.name) {
    const userInfo = document.createElement('div');
    userInfo.className = 'user-info';
    userInfo.innerHTML = `
      <div class="welcome">Welcome,</div>
      <div class="username">${user.name}</div>
      <button class="logout-btn" onclick="logout()">Logout</button>
    `;
    
    const themeBtn = sidebar.querySelector('.theme-btn');
    sidebar.insertBefore(userInfo, themeBtn);
  }
}

// Logout function
function logout() {
  localStorage.removeItem('currentUser');
  localStorage.removeItem('favourites');
  localStorage.removeItem('watchlater');
  window.location.href = 'login.html';
}

// Initialize when page loads
function initializeApp() {
  // Check if user is logged in
  const user = JSON.parse(localStorage.getItem('currentUser') || 'null');
  
  if (!user) {
    // Redirect to login if not authenticated
    window.location.href = 'login.html';
    return;
  }

  // Search input handler
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      const query = this.value.trim();
      if (clearBtn) clearBtn.style.display = query ? 'block' : 'none';
      
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        searchMovies(query);
      }, 500);
    });
  }

  // Close modal when clicking outside
  if (modal) {
    modal.addEventListener('click', function(event) {
      if (event.target === modal) {
        closeModal();
      }
    });
  }

  // Close modal with Escape key
  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' && modal && modal.style.display === 'block') {
      closeModal();
    }
  });

  // Load saved theme
  try {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      document.body.classList.add('light');
    }
  } catch (error) {
    console.log('Error loading theme:', error);
  }

  // Add logout functionality
  addLogoutButton();

  // Start the app
  loadTrending();
}

// Wait for page to load completely
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}