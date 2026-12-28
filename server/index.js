require('dotenv').config();
const express = require('express');
const cors = require('cors');

const userRoutes = require('./routes/users');
const taskRoutes = require('./routes/tasks');
const gameRoutes = require('./routes/game');

const app = express();
const PORT = process.env.PORT || 5001;

//Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || '*',
}));
app.use(express.json());

//Routes
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/game', gameRoutes);

//Check if the server is running
app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

//Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});