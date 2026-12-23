const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// 1. KAYIT OL (POST /api/users/register)
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Please fill in all fields.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be atleast 6 characters.'});
    }

    // E-posta kontrolü (.fields OLMADAN doğrudan prisma.user.findUnique)
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'This email address is already in use.' });
    }

    // Şifreyi hash'le
    const passwordHash = await bcrypt.hash(password, 10);

    // Kullanıcıyı oluştur
    const newUser = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
      },
    });

    // JWT Token üret
    const token = jwt.sign({ userId: newUser.id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.status(201).json({
      message: 'Registration Successful!',
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        xp: newUser.xp,
        level: newUser.level,
      },
    });
  } catch (error) {
    console.error('Register hatası:', error);
    res.status(500).json({ error: 'Internal Server Error.' });
  }
});

// 2. GİRİŞ YAP (POST /api/users/login)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({
      message: 'Loggin Successful!',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        xp: user.xp,
        level: user.level,
      },
    });
  } catch (error) {
    console.error('Login hatası:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// 3. KULLANICI PROFİLİ GETİR (GET /api/users/profile)
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        username: true,
        email: true,
        xp: true,
        streak: true,
        lobbyCode: true,
        level: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User cannot found.' });
    }

    res.json(user);
  } catch (error) {
    console.error('Profile hatası:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

//4. Update profile and lobby code
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { username, lobbyCode } = req.body;

    //gönderilen alanları dinamik olarak hazırla
    const updateData = {};
    if (username && username.trim().length >=3) {
      updateData.username = username.trim();
    }
    if (lobbyCode !== undefined) {
      //lobi kodunu standartlaştırmak için büyük harfe çevirip boşlukları siliyoruz
      updateData.lobbyCode = lobbyCode ? lobbyCode.trim().toUpperCase() : null;
    }

    const updateUser = await prisma.user.update({
      where: { id: req.user.userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        xp: true,
        level: true,
        streak: true,
        lobbyCode: true,
      },
    });

    res.json({
      message: 'Profile Updated.',
      user: updateUser,
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Profile couldnt updated.'});
  }
});

module.exports = router;