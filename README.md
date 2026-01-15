# Fullstack Chat Application

A real-time chat application built with the MERN stack (MongoDB, Express, React, Node.js), Socket.io, and Tailwind CSS.

## 🚀 Tech Stack

### Frontend
- **Framework:** [React](https://react.dev/) (powered by [Vite](https://vitejs.dev/))
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) & [DaisyUI](https://daisyui.com/)
- **State Management:** [Zustand](https://github.com/pmndrs/zustand)
- **Routing:** [React Router DOM](https://reactrouter.com/)
- **Real-time:** [Socket.io Client](https://socket.io/)
- **HTTP Client:** [Axios](https://axios-http.com/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Notifications:** [React Hot Toast](https://react-hot-toast.com/)

### Backend
- **Runtime:** [Node.js](https://nodejs.org/)
- **Framework:** [Express](https://expressjs.com/)
- **Database:** [MongoDB](https://www.mongodb.com/) (ODm: [Mongoose](https://mongoosejs.com/))
- **Real-time:** [Socket.io](https://socket.io/)
- **Authentication:** [JWT](https://jwt.io/) & [Bcryptjs](https://www.npmjs.com/package/bcryptjs)
- **Image Storage:** [Cloudinary](https://cloudinary.com/)
- **Push Notifications:** [Web-push](https://www.npmjs.com/package/web-push)

## ✨ Features

- **Real-time Messaging**: Instant message delivery using Socket.io.
- **Group Chats**: Create groups, add/remove members, and chat with multiple people.
- **Message Editing**: Edit sent messages in real-time.
- **Video & Audio Calling**: 
    - 1-on-1 Private Calls (Video/Audio)
    - Group Video/Audio Calls (Mesh Network Topology)
    - Call Controls: Mute/Unmute, Camera Toggle
    - Ringing Notifications for Groups
- **Media Sharing**: Send images and screenshots.
- **User Presence**: Real-time online/offline status.
- **Authentication**: Secure JWT-based authentication.
- **Responsive Design**: Glassmorphism UI using Tailwind CSS and DaisyUI.
- **State Management:** Efficient state handling with Zustand.
- **Image Uploads:** Support for sharing images via Cloudinary.
- **Notifications:** Real-time toast notifications for user actions.
- **Emoji Support:** Integrated emoji picker for expressive chats.

## 🛠️ Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MongoDB Connection URI
- Cloudinary API Keys

### Installation

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd fullstack-chat-app
    ```

2.  **Install dependencies:**

    For the backend:
    ```bash
    cd backend
    npm install
    ```

    For the frontend:
    ```bash
    cd ../frontend
    npm install
    ```

### Configuration

Create a `.env` file in the `backend` directory with the following variables:
```env
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
NODE_ENV=development
```

*(Optional)* Create a `.env` file in the `frontend` directory if required by your specific setup (e.g., API base URL adjustments).

### Running the Application

1.  **Start the Backend Server:**
    ```bash
    cd backend
    npm run dev
    ```
    The server will start on port 5000 (or as specified in .env).

2.  **Start the Frontend Development Server:**
    ```bash
    cd frontend
    npm run dev
    ```
    The application will be accessible at `http://localhost:5173`.

## 📜 Scripts

**Root Directory:**
- `npm run build`: Installs dependencies for both backend and frontend, and builds the frontend.
- `npm start`: Starts the backend server.

**Backend:**
- `npm run dev`: Starts the backend server with Nodemon (auto-restart).
- `npm start`: Starts the backend server.

**Frontend:**
- `npm run dev`: Starts the Vite development server.
- `npm run build`: Builds the frontend for production.
- `npm run lint`: Runs ESLint.

## 📄 License

This project is licensed under the ISC License.
