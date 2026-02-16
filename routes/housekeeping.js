/**
 * Housekeeping Routes
 * 
 * Handles all functionality for the Housekeeping Staff role:
 * - Dashboard with task overview
 * - View and manage cleaning tasks
 * - Update room status after cleaning
 * - View guest feedback for assigned rooms
 * - Mark issues as fixed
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
 * GET /housekeeping/dashboard
 * Display the housekeeping dashboard with task overview
 */
router.get('/dashboard', (req, res) => {
    // Read all necessary data
    const tasksData = readData('cleaningTasks.json');
    const roomsData = readData('rooms.json');
    
    // Calculate statistics
    const stats = {
        totalPending: tasksData.tasks.filter(t => t.status === 'pending').length,
        totalInProgress: tasksData.tasks.filter(t => t.status === 'in-progress').length,
        totalCompleted: tasksData.tasks.filter(t => t.status === 'completed' && 
            t.completedAt === new Date().toISOString().split('T')[0]).length,
        needsCleaning: roomsData.rooms.filter(r => r.status === 'needs-cleaning').length,
        beingCleaned: roomsData.rooms.filter(r => r.status === 'being-cleaned').length
    };
    
    // Get pending and in-progress tasks with room details
    const activeTasks = tasksData.tasks
        .filter(t => t.status !== 'completed')
        .map(task => {
            const room = roomsData.rooms.find(r => r.id === task.roomId);
            return {
                ...task,
                room: room || null
            };
        });
    
    // Render dashboard view
    res.render('housekeeping/dashboard', {
        stats: stats,
        tasks: activeTasks,
        title: 'Housekeeping Dashboard'
    });
});

// ==================== TASKS ROUTES ====================

/**
 * GET /housekeeping/tasks
 * Display all cleaning tasks
 */
router.get('/tasks', (req, res) => {
    const tasksData = readData('cleaningTasks.json');
    const roomsData = readData('rooms.json');
    const feedbackData = readData('feedback.json');
    
    // Get all tasks with room and feedback details
    const allTasks = tasksData.tasks.map(task => {
        const room = roomsData.rooms.find(r => r.id === task.roomId);
        const roomFeedback = feedbackData.feedback.filter(f => f.roomId === task.roomId);
        
        return {
            ...task,
            room: room || null,
            recentFeedback: roomFeedback.slice(-3).reverse()
        };
    });
    
    // Sort by status (pending first, then in-progress, then completed)
    const statusOrder = { 'pending': 1, 'in-progress': 2, 'completed': 3 };
    allTasks.sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
    
    res.render('housekeeping/tasks', {
        tasks: allTasks,
        title: 'Cleaning Tasks'
    });
});

// ==================== UPDATE ROOM STATUS ROUTES ====================

/**
 * GET /housekeeping/update/:roomId
 * Display form to update room status
 */
router.get('/update/:roomId', (req, res) => {
    const roomId = parseInt(req.params.roomId);
    
    // Read data
    const roomsData = readData('rooms.json');
    const tasksData = readData('cleaningTasks.json');
    const feedbackData = readData('feedback.json');
    
    // Find the room
    const room = roomsData.rooms.find(r => r.id === roomId);
    if (!room) {
        return res.status(404).send('Room not found');
    }
    
    // Find the current task for this room
    const currentTask = tasksData.tasks.find(
        t => t.roomId === roomId && t.status !== 'completed'
    );
    
    // Get recent feedback for this room
    const roomFeedback = feedbackData.feedback
        .filter(f => f.roomId === roomId)
        .slice(-5)
        .reverse();
    
    res.render('housekeeping/update', {
        room: room,
        task: currentTask,
        feedback: roomFeedback,
        error: null,
        success: null,
        title: `Update Room ${roomId}`
    });
});

/**
 * POST /housekeeping/update/:roomId
 * Process room status update
 */
router.post('/update/:roomId', (req, res) => {
    const roomId = parseInt(req.params.roomId);
    const { action, notes, issueFixed } = req.body;
    
    // Read data files
    const roomsData = readData('rooms.json');
    const tasksData = readData('cleaningTasks.json');
    
    // Find the room
    const roomIndex = roomsData.rooms.findIndex(r => r.id === roomId);
    if (roomIndex === -1) {
        return res.status(404).send('Room not found');
    }
    
    // Find the current task for this room
    const taskIndex = tasksData.tasks.findIndex(
        t => t.roomId === roomId && t.status !== 'completed'
    );
    
    // Handle different actions
    if (action === 'start') {
        // Mark task as in-progress
        if (taskIndex !== -1) {
            tasksData.tasks[taskIndex].status = 'in-progress';
        }
        // Update room status
        roomsData.rooms[roomIndex].status = 'being-cleaned';
        
    } else if (action === 'complete') {
        // Mark task as completed
        if (taskIndex !== -1) {
            tasksData.tasks[taskIndex].status = 'completed';
            tasksData.tasks[taskIndex].completedAt = new Date().toISOString().split('T')[0];
            if (notes) {
                tasksData.tasks[taskIndex].housekeepingNotes = notes;
            }
            if (issueFixed) {
                tasksData.tasks[taskIndex].issueFixed = true;
            }
        }
        // Update room status to available
        roomsData.rooms[roomIndex].status = 'available';
        
    } else if (action === 'report-issue') {
        // Keep task pending but add notes
        if (taskIndex !== -1 && notes) {
            tasksData.tasks[taskIndex].housekeepingNotes = notes;
            tasksData.tasks[taskIndex].issueReported = true;
        }
        // Room stays in needs-cleaning status
    }
    
    // Save changes
    writeData('rooms.json', roomsData);
    writeData('cleaningTasks.json', tasksData);
    
    // Get updated data for rendering
    const room = roomsData.rooms[roomIndex];
    const currentTask = taskIndex !== -1 ? tasksData.tasks[taskIndex] : null;
    const feedbackData = readData('feedback.json');
    const roomFeedback = feedbackData.feedback
        .filter(f => f.roomId === roomId)
        .slice(-5)
        .reverse();
    
    // Determine success message
    let successMessage = '';
    if (action === 'start') {
        successMessage = `Started cleaning Room ${roomId}`;
    } else if (action === 'complete') {
        successMessage = `Room ${roomId} marked as clean and ready for guests!`;
    } else if (action === 'report-issue') {
        successMessage = `Issue reported for Room ${roomId}`;
    }
    
    res.render('housekeeping/update', {
        room: room,
        task: currentTask,
        feedback: roomFeedback,
        error: null,
        success: successMessage,
        title: `Update Room ${roomId}`
    });
});

// ==================== MARK ISSUE FIXED ====================

/**
 * POST /housekeeping/mark-fixed/:taskId
 * Mark an issue as fixed
 */
router.post('/mark-fixed/:taskId', (req, res) => {
    const taskId = parseInt(req.params.taskId);
    const { notes } = req.body;
    
    // Read data
    const tasksData = readData('cleaningTasks.json');
    
    // Find the task
    const taskIndex = tasksData.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) {
        return res.status(404).send('Task not found');
    }
    
    // Update task
    tasksData.tasks[taskIndex].issueFixed = true;
    tasksData.tasks[taskIndex].fixNotes = notes || '';
    tasksData.tasks[taskIndex].fixedAt = new Date().toISOString().split('T')[0];
    
    // Save changes
    writeData('cleaningTasks.json', tasksData);
    
    // Redirect back to tasks page
    res.redirect('/housekeeping/tasks');
});

// Export the router
module.exports = router;