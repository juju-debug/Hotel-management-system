# Hotel Management System

A Multi-page Application (MPA) for hotel management with two user roles: **Receptionist** and **Housekeeping Staff**.

## Project Overview

This is a class project for demonstration purposes, built with simplicity and clarity in mind. It demonstrates a complete hotel management workflow including:

- **Guest Check-in/Check-out** - Receptionists can check guests in and out of rooms
- **Room Status Tracking** - Visual dashboard showing room status with color-coded indicators
- **Cleaning Task Management** - Create, assign, and track cleaning tasks
- **Guest Feedback System** - 5-star rating system with comments

## Features

### For Receptionist Role:
- Login with username/password
- Check-in guests and assign rooms
- Check-out guests with feedback collection (5-star rating + comments)
- View all room statuses
- Create cleaning requests for housekeeping
- View room feedback history

### For Housekeeping Staff Role:
- Login with username/password
- View assigned cleaning tasks
- See guest feedback and ratings for rooms
- Update room status (start cleaning, mark as complete)
- Report issues

### Shared Features:
- **Room Status Dashboard** - Visual grid showing all rooms with color-coded status:
  - **Green**: Available (clean & ready)
  - **Blue**: Occupied (clean)
  - **Red**: Needs cleaning
  - **Yellow**: Being cleaned

## Technical Stack

- **Node.js** with **Express.js** framework
- **EJS** templating engine
- **Bootstrap 5** for styling
- **Font Awesome** for icons
- **express-session** for session management
- **JSON files** for data storage (no database)

## Installation

1. Clone or download the project
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open your browser and go to: `http://localhost:3000`

## Demo Credentials

- **Receptionist**: `receptionist` / `pass123`
- **Housekeeping**: `housekeeping` / `pass123`

## Project Structure

```
hotel-management/
|-- data/
|   |-- users.json           # User accounts
|   |-- rooms.json           # Room information
|   |-- cleaningTasks.json   # Cleaning tasks
|   |-- feedback.json        # Guest feedback
|
|-- public/
|   |-- css/                 # Custom CSS files
|   |-- js/                  # Client-side JavaScript
|
|-- routes/
|   |-- auth.js              # Authentication routes
|   |-- receptionist.js      # Receptionist routes
|   |-- housekeeping.js      # Housekeeping routes
|
|-- views/
|   |-- login.ejs            # Login page
|   |-- error.ejs            # Error page
|   |-- receptionist/
|   |   |-- dashboard.ejs    # Receptionist dashboard
|   |   |-- checkin.ejs      # Check-in form
|   |   |-- checkout.ejs     # Check-out form
|   |   |-- rooms.ejs        # Room status list
|   |   |-- room-history.ejs # Room feedback history
|   |   |-- add-cleaning.ejs # Create cleaning request
|   |
|   |-- housekeeping/
|   |   |-- dashboard.ejs    # Housekeeping dashboard
|   |   |-- tasks.ejs        # All tasks list
|   |   |-- update.ejs       # Update room status
|   |
|   |-- shared/
|       |-- status-dashboard.ejs  # Visual room dashboard
|
|-- app.js                   # Main application file
|-- package.json             # Project configuration
|-- README.md                # This file
```

## Page Routes

### Public Routes
- `GET /` - Home (redirects based on role)
- `GET /login` - Login page
- `POST /login` - Process login
- `GET /logout` - Logout

### Receptionist Routes (requires authentication)
- `GET /receptionist/dashboard` - Main dashboard
- `GET /receptionist/checkin` - Check-in form
- `POST /receptionist/checkin` - Process check-in
- `GET /receptionist/checkout` - Check-out form
- `POST /receptionist/checkout` - Process check-out
- `GET /receptionist/rooms` - All rooms status
- `GET /receptionist/rooms/:id/history` - Room feedback history
- `GET /receptionist/add-cleaning` - Create cleaning request
- `POST /receptionist/add-cleaning` - Save cleaning request

### Housekeeping Routes (requires authentication)
- `GET /housekeeping/dashboard` - Main dashboard
- `GET /housekeeping/tasks` - All tasks list
- `GET /housekeeping/update/:roomId` - Update room status
- `POST /housekeeping/update/:roomId` - Process update

### Shared Routes
- `GET /dashboard` - Visual room status dashboard

## Data Structures

### users.json
```json
{
  "users": [
    { "id": 1, "username": "receptionist", "password": "pass123", "role": "receptionist" },
    { "id": 2, "username": "housekeeping", "password": "pass123", "role": "housekeeping" }
  ]
}
```

### rooms.json
```json
{
  "rooms": [
    {
      "id": 101,
      "status": "available",
      "type": "Standard",
      "currentGuest": null,
      "averageRating": 4.5
    }
  ]
}
```

### cleaningTasks.json
```json
{
  "tasks": [
    {
      "id": 1,
      "roomId": 101,
      "status": "pending",
      "guestRating": 4,
      "guestNotes": "AC making noise",
      "createdAt": "2026-02-04",
      "completedAt": null
    }
  ]
}
```

### feedback.json
```json
{
  "feedback": [
    {
      "id": 1,
      "roomId": 101,
      "guestName": "John Doe",
      "rating": 5,
      "comments": "Everything was perfect!",
      "date": "2026-02-04"
    }
  ]
}
```

## Rating Badges

The system displays visual badges based on guest ratings:

- **Excellent** (5 stars): Green badge
- **Good** (4 stars): Blue badge
- **Fair** (3 stars): Yellow badge
- **Needs Attention** (1-2 stars): Red badge

## Demo Flow

1. **Login** as Receptionist
2. **Check-in** a guest to an available room
3. **Check-out** the guest and leave feedback
4. **View** the Room Dashboard to see status changes
5. **Login** as Housekeeping
6. **View** assigned cleaning tasks
7. **Update** room status after cleaning
8. **View** the Room Dashboard to see room become available

## Notes

- This is a **class project** for demonstration purposes
- No production-level security (plain text passwords)
- No database - uses JSON files for simplicity
- Designed for easy 5-10 minute presentation

## Author

Hotel Management Team - Class Project 2026

## License

ISC