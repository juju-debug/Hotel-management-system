/**
 * Receptionist Routes
 * 
 * Handles all functionality for the Receptionist role:
 * - Dashboard with overview statistics
 * - Check-in guests and assign rooms
 * - Check-out guests with feedback collection
 * - View room status and history
 * - Create cleaning requests
 * 
 * @author Hotel Management Team
 */

const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// ==================== HELPER FUNCTIONS ====================

/**
 * Read JSON data from a file
 * @param {string} filename - Name of the JSON file in data folder
 * @returns {Object} Parsed JSON data
 */
function readData(filename) {
    const filePath = path.join(__dirname, '../data', filename);
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
}

/**
 * Write JSON data to a file
 * @param {string} filename - Name of the JSON file in data folder
 * @param {Object} data - Data to write
 */
function writeData(filename, data) {
    const filePath = path.join(__dirname, '../data', filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

/**
 * Generate a unique ID for new records
 * @param {Array} items - Array of existing items
 * @returns {number} New unique ID
 */
function generateId(items) {
    if (items.length === 0) return 1;
    return Math.max(...items.map(item => item.id)) + 1;
}

// ==================== DASHBOARD ROUTE ====================

/**
 * GET /receptionist/dashboard
 * Display the receptionist dashboard with overview statistics
 */
router.get('/dashboard', (req, res) => {
    // Read all necessary data
    const roomsData = readData('rooms.json');
    const tasksData = readData('cleaningTasks.json');
    const feedbackData = readData('feedback.json');
    
    // Calculate statistics for the dashboard
    const stats = {
        totalRooms: roomsData.rooms.length,
        available: roomsData.rooms.filter(r => r.status === 'available').length,
        occupied: roomsData.rooms.filter(r => r.status === 'occupied').length,
        needsCleaning: roomsData.rooms.filter(r => r.status === 'needs-cleaning').length,
        beingCleaned: roomsData.rooms.filter(r => r.status === 'being-cleaned').length,
        pendingTasks: tasksData.tasks.filter(t => t.status === 'pending').length,
        averageRating: (roomsData.rooms.reduce((sum, r) => sum + r.averageRating, 0) / roomsData.rooms.length).toFixed(1)
    };
    
    // Get recent feedback (last 5 entries)
    const recentFeedback = feedbackData.feedback.slice(-5).reverse();
    
    // Render dashboard view
    res.render('receptionist/dashboard', {
        stats: stats,
        recentFeedback: recentFeedback,
        title: 'Receptionist Dashboard'
    });
});

// ==================== ROOM STATUS ROUTES ====================

/**
 * GET /receptionist/rooms
 * Display all rooms with their current status
 */
router.get('/rooms', (req, res) => {
    const roomsData = readData('rooms.json');
    const tasksData = readData('cleaningTasks.json');
    
    // Enhance rooms with task information
    const roomsWithTasks = roomsData.rooms.map(room => {
        const task = tasksData.tasks.find(t => t.roomId === room.id && t.status !== 'completed');
        return {
            ...room,
            currentTask: task || null
        };
    });
    
    res.render('receptionist/rooms', {
        rooms: roomsWithTasks,
        title: 'Room Status'
    });
});

/**
 * GET /receptionist/rooms/:id/history
 * Get feedback history for a specific room
 */
router.get('/rooms/:id/history', (req, res) => {
    const roomId = parseInt(req.params.id);
    const feedbackData = readData('feedback.json');
    const roomsData = readData('rooms.json');
    
    // Get room info
    const room = roomsData.rooms.find(r => r.id === roomId);
    
    // Get all feedback for this room
    const roomFeedback = feedbackData.feedback
        .filter(f => f.roomId === roomId)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.render('receptionist/room-history', {
        room: room,
        feedback: roomFeedback,
        title: `Room ${roomId} History`
    });
});

// ==================== CHECK-IN ROUTES ====================

/**
 * GET /receptionist/checkin
 * Display the check-in form with available rooms
 */
router.get('/checkin', (req, res) => {
    const roomsData = readData('rooms.json');
    
    // Get only available rooms for selection
    const availableRooms = roomsData.rooms.filter(r => r.status === 'available');
    
    res.render('receptionist/checkin', {
        rooms: availableRooms,
        error: null,
        success: null,
        title: 'Check-In Guest'
    });
});

/**
 * POST /receptionist/checkin
 * Process check-in form submission
 */
router.post('/checkin', (req, res) => {
    const { guestName, roomId, guestPhone, guestEmail } = req.body;
    
    // Validate required fields
    if (!guestName || !roomId) {
        const roomsData = readData('rooms.json');
        return res.render('receptionist/checkin', {
            rooms: roomsData.rooms.filter(r => r.status === 'available'),
            error: 'Please fill in all required fields',
            success: null,
            title: 'Check-In Guest'
        });
    }
    
    // Read and update rooms data
    const roomsData = readData('rooms.json');
    const roomIndex = roomsData.rooms.findIndex(r => r.id === parseInt(roomId));
    
    if (roomIndex === -1) {
        return res.render('receptionist/checkin', {
            rooms: roomsData.rooms.filter(r => r.status === 'available'),
            error: 'Selected room not found',
            success: null,
            title: 'Check-In Guest'
        });
    }
    
    // Update room status
    roomsData.rooms[roomIndex].status = 'occupied';
    roomsData.rooms[roomIndex].currentGuest = {
        name: guestName,
        phone: guestPhone || '',
        email: guestEmail || '',
        checkInDate: new Date().toISOString().split('T')[0]
    };
    
    writeData('rooms.json', roomsData);
    
    // Show success message
    const availableRooms = roomsData.rooms.filter(r => r.status === 'available');
    res.render('receptionist/checkin', {
        rooms: availableRooms,
        error: null,
        success: `Guest ${guestName} checked into Room ${roomId} successfully!`,
        title: 'Check-In Guest'
    });
});

// ==================== CHECK-OUT ROUTES ====================

/**
 * GET /receptionist/checkout
 * Display the check-out form with occupied rooms
 */
router.get('/checkout', (req, res) => {
    const roomsData = readData('rooms.json');
    
    // Get only occupied rooms for selection
    const occupiedRooms = roomsData.rooms.filter(r => r.status === 'occupied');
    
    res.render('receptionist/checkout', {
        rooms: occupiedRooms,
        error: null,
        success: null,
        title: 'Check-Out Guest'
    });
});

/**
 * POST /receptionist/checkout
 * Process check-out form submission with feedback
 */
router.post('/checkout', (req, res) => {
    const { roomId, rating, comments, issueReported } = req.body;
    
    // Validate required fields
    if (!roomId || !rating) {
        const roomsData = readData('rooms.json');
        return res.render('receptionist/checkout', {
            rooms: roomsData.rooms.filter(r => r.status === 'occupied'),
            error: 'Please select a room and provide a rating',
            success: null,
            title: 'Check-Out Guest'
        });
    }
    
    // Read all data files
    const roomsData = readData('rooms.json');
    const feedbackData = readData('feedback.json');
    const tasksData = readData('cleaningTasks.json');
    
    // Find the room
    const roomIndex = roomsData.rooms.findIndex(r => r.id === parseInt(roomId));
    
    if (roomIndex === -1) {
        return res.render('receptionist/checkout', {
            rooms: roomsData.rooms.filter(r => r.status === 'occupied'),
            error: 'Selected room not found',
            success: null,
            title: 'Check-Out Guest'
        });
    }
    
    const room = roomsData.rooms[roomIndex];
    const guestName = room.currentGuest ? room.currentGuest.name : 'Unknown Guest';
    
    // Create feedback entry
    const newFeedback = {
        id: generateId(feedbackData.feedback),
        roomId: parseInt(roomId),
        guestName: guestName,
        rating: parseInt(rating),
        comments: comments || '',
        date: new Date().toISOString().split('T')[0]
    };
    feedbackData.feedback.push(newFeedback);
    
    // Update room's average rating
    const roomFeedback = feedbackData.feedback.filter(f => f.roomId === parseInt(roomId));
    const avgRating = roomFeedback.reduce((sum, f) => sum + f.rating, 0) / roomFeedback.length;
    roomsData.rooms[roomIndex].averageRating = Math.round(avgRating * 10) / 10;
    
    // Update room status based on issue reported
    if (issueReported === 'yes') {
        // Room needs cleaning/repair
        roomsData.rooms[roomIndex].status = 'needs-cleaning';
        
        // Create cleaning task
        const newTask = {
            id: generateId(tasksData.tasks),
            roomId: parseInt(roomId),
            status: 'pending',
            guestRating: parseInt(rating),
            guestNotes: comments || 'Issue reported by guest',
            createdAt: new Date().toISOString().split('T')[0],
            completedAt: null
        };
        tasksData.tasks.push(newTask);
    } else {
        // Room just needs standard cleaning
        roomsData.rooms[roomIndex].status = 'needs-cleaning';
        
        // Create standard cleaning task
        const newTask = {
            id: generateId(tasksData.tasks),
            roomId: parseInt(roomId),
            status: 'pending',
            guestRating: parseInt(rating),
            guestNotes: comments || 'Standard cleaning required',
            createdAt: new Date().toISOString().split('T')[0],
            completedAt: null
        };
        tasksData.tasks.push(newTask);
    }
    
    // Clear guest information
    roomsData.rooms[roomIndex].currentGuest = null;
    
    // Save all changes
    writeData('rooms.json', roomsData);
    writeData('feedback.json', feedbackData);
    writeData('cleaningTasks.json', tasksData);
    
    // Show success message
    const occupiedRooms = roomsData.rooms.filter(r => r.status === 'occupied');
    res.render('receptionist/checkout', {
        rooms: occupiedRooms,
        error: null,
        success: `Guest checked out from Room ${roomId}. Feedback recorded with ${rating} star(s).`,
        title: 'Check-Out Guest'
    });
});

// ==================== CLEANING REQUEST ROUTES ====================

/**
 * GET /receptionist/add-cleaning
 * Display form to create a cleaning request
 */
router.get('/add-cleaning', (req, res) => {
    const roomsData = readData('rooms.json');
    
    // Get rooms that might need cleaning (all except being-cleaned)
    const roomsForCleaning = roomsData.rooms.filter(r => r.status !== 'being-cleaned');
    
    res.render('receptionist/add-cleaning', {
        rooms: roomsForCleaning,
        error: null,
        success: null,
        title: 'Add Cleaning Request'
    });
});

/**
 * POST /receptionist/add-cleaning
 * Create a new cleaning task
 */
router.post('/add-cleaning', (req, res) => {
    const { roomId, priority, notes } = req.body;
    
    // Validate required fields
    if (!roomId) {
        const roomsData = readData('rooms.json');
        return res.render('receptionist/add-cleaning', {
            rooms: roomsData.rooms.filter(r => r.status !== 'being-cleaned'),
            error: 'Please select a room',
            success: null,
            title: 'Add Cleaning Request'
        });
    }
    
    // Read data files
    const roomsData = readData('rooms.json');
    const tasksData = readData('cleaningTasks.json');
    
    // Check if room already has a pending task
    const existingTask = tasksData.tasks.find(
        t => t.roomId === parseInt(roomId) && t.status !== 'completed'
    );
    
    if (existingTask) {
        const roomsForCleaning = roomsData.rooms.filter(r => r.status !== 'being-cleaned');
        return res.render('receptionist/add-cleaning', {
            rooms: roomsForCleaning,
            error: 'This room already has a pending cleaning task',
            success: null,
            title: 'Add Cleaning Request'
        });
    }
    
    // Create new cleaning task
    const newTask = {
        id: generateId(tasksData.tasks),
        roomId: parseInt(roomId),
        status: 'pending',
        priority: priority || 'normal',
        guestRating: null,
        guestNotes: notes || 'Cleaning requested by receptionist',
        createdAt: new Date().toISOString().split('T')[0],
        completedAt: null
    };
    tasksData.tasks.push(newTask);
    
    // Update room status if it was available or occupied
    const roomIndex = roomsData.rooms.findIndex(r => r.id === parseInt(roomId));
    if (roomIndex !== -1) {
        if (roomsData.rooms[roomIndex].status === 'available') {
            roomsData.rooms[roomIndex].status = 'needs-cleaning';
        }
    }
    
    // Save changes
    writeData('cleaningTasks.json', tasksData);
    writeData('rooms.json', roomsData);
    
    // Show success
    const roomsForCleaning = roomsData.rooms.filter(r => r.status !== 'being-cleaned');
    res.render('receptionist/add-cleaning', {
        rooms: roomsForCleaning,
        error: null,
        success: `Cleaning request created for Room ${roomId}`,
        title: 'Add Cleaning Request'
    });
});

// Export the router
module.exports = router;