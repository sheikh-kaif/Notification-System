# 🔔 Notification System with Authentication

A real-time notification system built with React, Express, and Socket.io featuring secure user authentication and role-based access.

## 📋 Features

✅ **User Authentication**
- Secure login and registration
- Email validation
- Password hashing with bcrypt
- JWT token-based authentication
- Remember me functionality

✅ **Real-time Notifications**
- Socket.io-based real-time messaging
- Online user tracking
- Notification history
- Live connection status

✅ **User-friendly Interface**
- Responsive design with Tailwind CSS
- Protected routes for authenticated users
- Navigation bar with user profile
- Loading states and error handling
- Mobile-friendly layout

## 🏗️ Tech Stack

**Frontend:**
- React 19 with Vite
- React Router for navigation
- Tailwind CSS for styling
- Axios for HTTP requests
- Socket.io for real-time communication

**Backend:**
- Node.js with Express
- MongoDB for user data
- JWT for authentication
- bcryptjs for password hashing
- Socket.io for real-time events

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running locally or MongoDB Atlas connection string)
- npm or yarn

### Backend Setup

1. **Navigate to server directory:**
   ```bash
   cd server
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create `.env` file:**
   ```env
   MONGO_URI=mongodb://localhost:27017/notification-system
   JWT_SECRET=your_jwt_secret_key_change_in_production
   PORT=5000
   NODE_ENV=development
   ```

4. **Start MongoDB:**
   ```bash
   # On Windows
   mongod
   
   # On macOS
   brew services start mongodb-community
   ```

5. **Start the server:**
   ```bash
   npm run dev
   ```
   Server will run on `http://localhost:5000`

### Frontend Setup

1. **Navigate to client directory:**
   ```bash
   cd client
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```
   Client will run on `http://localhost:5173`

## 📝 API Endpoints

### Authentication Endpoints

**Register**
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "username",
  "password": "password123",
  "confirmPassword": "password123"
}
```

**Login**
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Verify Token**
```http
POST /api/auth/verify
Authorization: Bearer <token>
```

**Logout**
```http
POST /api/auth/logout
Authorization: Bearer <token>
```

## 🔌 Socket.io Events

**Client → Server:**
- `register-user` - Register user with system
- `send-notification` - Send notification to another user

**Server → Client:**
- `receive-notification` - Receive notification from another user
- `users-online` - List of online users
- `notification-error` - Notification delivery error

## 🔐 Security Features

✅ Password hashing with bcrypt
✅ JWT token authentication
✅ Token verification on socket connections
✅ Email validation
✅ Secure token storage in localStorage
✅ Protected routes (ProtectedRoute component)
✅ CORS configuration
✅ Automatic token refresh on page load

## 📂 Project Structure

```
notification-system/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── AssignId.jsx
│   │   │   └── SendNotification.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── socket.js
│   │   └── index.css
│   └── package.json
├── server/
│   ├── models/
│   │   └── User.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   └── auth.js
│   ├── index.js
│   ├── .env
│   └── package.json
└── README.md
```

## 🧪 Testing the Application

1. **Register a new account:**
   - Navigate to `/register`
   - Fill in email, username, password
   - Click "Create Account"

2. **Login:**
   - Navigate to `/login`
   - Enter credentials
   - Click "Sign In"

3. **Send Notifications:**
   - Set your user ID in the dashboard
   - Enter recipient's user ID
   - Type message and send

## 🐛 Troubleshooting

**Connection refused errors:**
- Ensure MongoDB is running
- Check if server is running on port 5000
- Verify CORS settings

**Authentication failing:**
- Clear localStorage and try again
- Check `.env` file configuration
- Verify JWT_SECRET matches

**Socket.io not connecting:**
- Ensure token is being sent
- Check browser console for errors
- Verify server and client URLs match

## 🎯 Next Steps / Future Enhancements

- Add email verification
- Implement password reset functionality
- Add user profiles and avatars
- Implement notification categories/channels
- Add notification scheduling
- Implement read receipts
- Add user blocking feature
- Implement notification settings

## 📄 License

ISC

## 👥 Support

For issues or questions, please open an issue in the repository.

---

**Happy notifying! 🎉**
