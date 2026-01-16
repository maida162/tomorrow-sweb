// Show/hide forms
function showLogin() {
  document.getElementById('loginForm').classList.remove('hidden');
  document.getElementById('signupForm').classList.add('hidden');
  clearMessages();
}

function showSignup() {
  document.getElementById('loginForm').classList.add('hidden');
  document.getElementById('signupForm').classList.remove('hidden');
  clearMessages();
}

// Show/hide messages
function showError(message) {
  const errorDiv = document.getElementById('errorMessage');
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';
  document.getElementById('successMessage').style.display = 'none';
}

function showSuccess(message) {
  const successDiv = document.getElementById('successMessage');
  successDiv.textContent = message;
  successDiv.style.display = 'block';
  document.getElementById('errorMessage').style.display = 'none';
}

function clearMessages() {
  document.getElementById('errorMessage').style.display = 'none';
  document.getElementById('successMessage').style.display = 'none';
}

function showLoading(show) {
  document.getElementById('loading').style.display = show ? 'block' : 'none';
  const buttons = document.querySelectorAll('.btn');
  buttons.forEach(btn => btn.disabled = show);
}

// Simple local storage authentication (no backend)
function getUsers() {
  const users = localStorage.getItem('users');
  return users ? JSON.parse(users) : [];
}

function saveUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

function findUser(email) {
  const users = getUsers();
  return users.find(user => user.email === email);
}

// Login form handler
document.getElementById('loginFormElement').addEventListener('submit', function(e) {
  e.preventDefault();
  
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    showError('Please fill in all fields');
    return;
  }

  showLoading(true);
  clearMessages();

  // Simulate API delay
  setTimeout(() => {
    const user = findUser(email);
    
    if (!user) {
      showError('User not found. Please sign up first.');
      showLoading(false);
      return;
    }

    if (user.password !== password) {
      showError('Invalid password');
      showLoading(false);
      return;
    }

    // Login successful
    localStorage.setItem('currentUser', JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email
    }));
    
    showSuccess('Login successful! Redirecting...');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1500);
    
    showLoading(false);
  }, 1000);
});

// Signup form handler
document.getElementById('signupFormElement').addEventListener('submit', function(e) {
  e.preventDefault();
  
  const name = document.getElementById('signupName').value;
  const email = document.getElementById('signupEmail').value;
  const password = document.getElementById('signupPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  if (!name || !email || !password || !confirmPassword) {
    showError('Please fill in all fields');
    return;
  }

  if (password !== confirmPassword) {
    showError('Passwords do not match');
    return;
  }

  if (password.length < 6) {
    showError('Password must be at least 6 characters long');
    return;
  }

  showLoading(true);
  clearMessages();

  // Simulate API delay
  setTimeout(() => {
    const users = getUsers();
    
    // Check if user already exists
    if (findUser(email)) {
      showError('User with this email already exists');
      showLoading(false);
      return;
    }

    // Create new user
    const newUser = {
      id: Date.now().toString(),
      name: name,
      email: email,
      password: password,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    showSuccess('Account created successfully! Please login.');
    setTimeout(() => {
      showLogin();
      document.getElementById('loginEmail').value = email;
    }, 2000);
    
    showLoading(false);
  }, 1000);
});

// Check if user is already logged in
const currentUser = localStorage.getItem('currentUser');
if (currentUser) {
  window.location.href = 'index.html';
}