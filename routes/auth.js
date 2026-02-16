/**
 * Authentication Routes
 * 
 * Handles user login and logout functionality.
 * Uses session-based authentication with simple username/password validation.
 * 
 * Routes:
 * - GET /login - Display login form
 * - POST /login - Process login request
 * - GET /logout - Logout user and destroy session
 * 
 * @author Hotel Management Team
 */

const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// ==================== LOGIN ROUTES ====================

/**
 * GET /login
 * Display the login page
 * If user is already logged in, redirect to appropriate dashboard
 */
router.get('/login', (req, res) => {
    // Check if user is already logged in
    if (req.session.user) {
        // Redirect to appropriate dashboard based on role
        if (req.session.user.role === 'receptionist') {
            return res.redirect('/receptionist/dashboard');
        } else {
            return res.redirect('/housekeeping/dashboard');
        }
    }
    
    // Render login page with any error message
    res.render('login', { 
        error: null,
        title: 'Login - Hotel Management System'
    });
});

/**
 * POST /login
 * Process login form submission
 * Validates username and password against users.json
 */
router.post('/login', (req, res) => {
    // Extract credentials from form submission
    const { username, password } = req.body;
    
    // Validate that both fields are provided
    if (!username || !password) {
        return res.render('login', {
            error: 'Please enter both username and password',
            title: 'Login - Hotel Management System'
        });
    }
    
    // Read users data from JSON file
    const usersData = JSON.parse(
        fs.readFileSync(path.join(__dirname, '../data/users.json'), 'utf8')
    );
    
    // Find user with matching credentials
    const user = usersData.users.find(
        u => u.username === username && u.password === password
    );
    
    if (user) {
        // Authentication successful - create session
        req.session.user = {
            id: user.id,
            username: user.username,
            role: user.role
        };
        
        // Redirect to appropriate dashboard based on role
        if (user.role === 'receptionist') {
            res.redirect('/receptionist/dashboard');
        } else {
            res.redirect('/housekeeping/dashboard');
        }
    } else {
        // Authentication failed - show error
        res.render('login', {
            error: 'Invalid username or password',
            title: 'Login - Hotel Management System'
        });
    }
});

// ==================== LOGOUT ROUTE ====================

/**
 * GET /logout
 * Destroy the user session and redirect to login page
 */
router.get('/logout', (req, res) => {
    // Destroy the session
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
        }
        // Redirect to login page
        res.redirect('/login');
    });
});

// Export the router for use in app.js
module.exports = router;