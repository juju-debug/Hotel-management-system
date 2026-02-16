/**
 * Hotel Management System - Main Application File
 * 
 * This is the entry point for the Hotel Management System.
 * It sets up the Express server, configures middleware, and defines routes.
 * 
 * Features:
 * - Session-based authentication for Receptionist and Housekeeping roles
 * - Room management (check-in, check-out, status tracking)
 * - Cleaning task management
 * - Guest feedback system with 5-star ratings
 * 
 * @author Hotel Management Team
 * @version 1.0.0
 */

// Import required modules
const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

// Import route handlers
const authRoutes = require('./routes/auth');
const receptionistRoutes = require('./routes/receptionist');
const housekeepingRoutes = require('./routes/housekeeping');

// Initialize Express application
const app = express();

// Set the port number (use environment variable or default to 3000)
const PORT = process.env.PORT || 3000;

// ==================== MIDDLEWARE CONFIGURATION ====================

// Serve static files from the 'public' directory
// This allows CSS, JS, and images to be accessed by the client
app.use(express.static(path.join(__dirname, 'public')));

// Parse URL-encoded bodies (form data)
// This is needed for handling form submissions
app.use(bodyParser.urlencoded({ extended: true }));

// Parse JSON bodies (API requests)
app.use(bodyParser.json());

// Configure session management
// Sessions are used to store user login state between requests
app.use(session({
    secret: 'hotel-management-secret-key', // Secret key for signing session ID
    resave: false,                         // Don't save session if unmodified
    saveUninitialized: false,              // Don't create session until something stored
    cookie: {
        maxAge: 24 * 60 * 60 * 1000       // Session expires after 24 hours
    }
}));

// ==================== VIEW ENGINE SETUP ====================

// Set EJS as the templating engine
// EJS allows us to embed JavaScript in HTML templates
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==================== GLOBAL MIDDLEWARE ====================

/**
 * Middleware to make user information available to all templates
 * This allows us to show/hide elements based on user role
 */
app.use((req, res, next) => {
    // Make user available in all EJS templates
    res.locals.user = req.session.user || null;
    next();
});

/**
 * Middleware to protect routes that require authentication
 * Redirects to login page if user is not logged in
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        // User not logged in, redirect to login page
        return res.redirect('/login');
    }
    next();
};

/**
 * Middleware to check if user has specific role
 * @param {string} role - Required role ('receptionist' or 'housekeeping')
 */
const requireRole = (role) => {
    return (req, res, next) => {
        if (req.session.user && req.session.user.role === role) {
            next();
        } else {
            // User doesn't have required role
            res.status(403).send('Access Denied: You do not have permission to view this page.');
        }
    };
};

// ==================== ROUTE CONFIGURATION ====================

// Authentication routes (login, logout)
app.use('/', authRoutes);

// Receptionist routes - protected by authentication and role check
app.use('/receptionist', requireAuth, requireRole('receptionist'), receptionistRoutes);

// Housekeeping routes - protected by authentication and role check
app.use('/housekeeping', requireAuth, requireRole('housekeeping'), housekeepingRoutes);

// ==================== SHARED ROUTES ====================

/**
 * Room Status Dashboard - Accessible by both roles
 * Shows all rooms with color-coded status indicators
 */
app.get('/dashboard', requireAuth, (req, res) => {
    // Read rooms data from JSON file
    const roomsData = JSON.parse(fs.readFileSync('./data/rooms.json', 'utf8'));
    const tasksData = JSON.parse(fs.readFileSync('./data/cleaningTasks.json', 'utf8'));
    const feedbackData = JSON.parse(fs.readFileSync('./data/feedback.json', 'utf8'));
    
    // Calculate statistics for the dashboard
    const stats = {
        totalRooms: roomsData.rooms.length,
        available: roomsData.rooms.filter(r => r.status === 'available').length,
        occupied: roomsData.rooms.filter(r => r.status === 'occupied').length,
        needsCleaning: roomsData.rooms.filter(r => r.status === 'needs-cleaning').length,
        beingCleaned: roomsData.rooms.filter(r => r.status === 'being-cleaned').length,
        averageRating: (roomsData.rooms.reduce((sum, r) => sum + r.averageRating, 0) / roomsData.rooms.length).toFixed(1)
    };
    
    // Render the dashboard view
    res.render('shared/status-dashboard', {
        rooms: roomsData.rooms,
        tasks: tasksData.tasks,
        feedback: feedbackData.feedback,
        stats: stats
    });
});

// ==================== HOME ROUTE ====================

/**
 * Home route - Redirects to appropriate dashboard based on user role
 */
app.get('/', (req, res) => {
    if (req.session.user) {
        // User is logged in, redirect to their dashboard
        if (req.session.user.role === 'receptionist') {
            res.redirect('/receptionist/dashboard');
        } else {
            res.redirect('/housekeeping/dashboard');
        }
    } else {
        // User not logged in, redirect to login page
        res.redirect('/login');
    }
});

// ==================== ERROR HANDLING ====================

/**
 * 404 Not Found handler
 * Catches requests to undefined routes
 */
app.use((req, res) => {
    res.status(404).render('error', {
        message: 'Page Not Found',
        error: { status: 404 }
    });
});

/**
 * Global error handler
 * Catches any unhandled errors
 */
app.use((err, req, res, next) => {
    console.error('Server Error:', err);
    res.status(500).render('error', {
        message: 'Internal Server Error',
        error: err
    });
});

// ==================== START SERVER ====================

/**
 * Start the Express server
 * Server will listen on the specified PORT
 */
app.listen(PORT, () => {
    console.log(`Hotel Management System is running on http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop the server');
});