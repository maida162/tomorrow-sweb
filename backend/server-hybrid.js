require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.'));

// Storage mode: 'mongodb' or 'json'
let storageMode = 'json';
let User = null;

// JSON file database
const DB_FILE = 'users.json';
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify([]));
}

// Try to connect to MongoDB
if (MONGODB_URI) {
  console.log('🔄 Attempting to connect to MongoDB...');
  console.log(`📍 Connection: ${MONGODB_URI}`);
  
  mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000
  })
  .then(() => {
    console.log('✅ Connected to MongoDB successfully!');
    console.log(`📊 Database: ${mongoose.connection.name}`);
    storageMode = 'mongodb';
    
    // Define User Schema
    const userSchema = new mongoose.Schema({
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      password: { type: String, required: true },
      favourites: { type: Array, default: [] },
      watchlater: { type: Array, default: [] },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    });
    
    User = mongoose.model('User', userSchema);
  })
  .catch((error) => {
    console.log('⚠️  MongoDB connection failed, using JSON file storage');
    console.log('💡 To use MongoDB, update .env with your MongoDB Atlas connection string');
    storageMode = 'json';
  });
} else {
  console.log('📝 Using JSON file storage (users.json)');
  console.log('💡 To use MongoDB, update .env with your MongoDB Atlas connection string');
}

// JSON file helper functions
function readUsers() {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function writeUsers(users) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2));
    return true;
  } catch (error) {
    return false;
  }
}

function findUserByEmail(email) {
  const users = readUsers();
  return users.find(user => user.email === email);
}

// Signup route
app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (storageMode === 'mongodb' && User) {
      // MongoDB storage
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      const newUser = new User({ name, email, password: hashedPassword });
      await newUser.save();
      
      res.status(201).json({
        success: true,
        message: 'User created successfully (MongoDB)'
      });
    } else {
      // JSON file storage
      const existingUser = findUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      const users = readUsers();
      users.push({
        id: Date.now().toString(),
        name,
        email,
        password: hashedPassword,
        favourites: [],
        watchlater: [],
        createdAt: new Date().toISOString()
      });

      if (writeUsers(users)) {
        res.status(201).json({
          success: true,
          message: 'User created successfully (JSON)'
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Error saving user'
        });
      }
    }
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Login route
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    if (storageMode === 'mongodb' && User) {
      // MongoDB storage
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      const token = jwt.sign(
        { userId: user._id, email: user.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        success: true,
        message: 'Login successful',
        user: { id: user._id, name: user.name, email: user.email },
        token
      });
    } else {
      // JSON file storage
      const user = findUserByEmail(email);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        success: true,
        message: 'Login successful',
        user: { id: user.id, name: user.name, email: user.email },
        token
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }
    req.user = user;
    next();
  });
}

// Save movies route
app.post('/api/save-movies', authenticateToken, async (req, res) => {
  try {
    const { favourites, watchlater } = req.body;

    if (storageMode === 'mongodb' && User) {
      // MongoDB storage
      const user = await User.findByIdAndUpdate(
        req.user.userId,
        {
          favourites: favourites || [],
          watchlater: watchlater || [],
          updatedAt: new Date()
        },
        { new: true }
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'Movie data saved successfully'
      });
    } else {
      // JSON file storage
      const users = readUsers();
      const userIndex = users.findIndex(u => u.id === req.user.userId);

      if (userIndex === -1) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      users[userIndex].favourites = favourites || [];
      users[userIndex].watchlater = watchlater || [];
      users[userIndex].updatedAt = new Date().toISOString();

      if (writeUsers(users)) {
        res.json({
          success: true,
          message: 'Movie data saved successfully'
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Error saving movie data'
        });
      }
    }
  } catch (error) {
    console.error('Save movies error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get movies route
app.get('/api/get-movies', authenticateToken, async (req, res) => {
  try {
    if (storageMode === 'mongodb' && User) {
      // MongoDB storage
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: {
          favourites: user.favourites || [],
          watchlater: user.watchlater || []
        }
      });
    } else {
      // JSON file storage
      const user = findUserByEmail(req.user.email);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: {
          favourites: user.favourites || [],
          watchlater: user.watchlater || []
        }
      });
    }
  } catch (error) {
    console.error('Get movies error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Serve login page as default
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

// Start server
app.listen(PORT, () => {
  console.log('');
  console.log('========================================');
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📱 Open browser: http://localhost:${PORT}`);
  console.log(`💾 Storage mode: ${storageMode.toUpperCase()}`);
  console.log('========================================');
  console.log('');
  if (storageMode === 'json') {
    console.log('💡 TIP: To use MongoDB Atlas:');
    console.log('   1. Create free account at https://mongodb.com/cloud/atlas');
    console.log('   2. Get your connection string');
    console.log('   3. Update MONGODB_URI in .env file');
    console.log('   4. Restart server');
    console.log('');
  }
});
