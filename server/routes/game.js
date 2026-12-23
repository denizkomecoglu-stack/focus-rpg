const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

// 1. POMODORO TAMAMLA, XP VE GÜNLÜK SERİ (STREAK) KAZAN (POST /api/game/complete-session)
router.post('/complete-session', async (req, res) => {
  try {
    const { duration } = req.body;
    const sessionDuration = parseInt(duration) || 25;
    const xpEarned = sessionDuration * 2;

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    });

    const newXp = user.xp + xpEarned;
    const newLevel = Math.floor(newXp / 100) + 1;
    const leveledUp = newLevel > user.level;

    // Günlük Seri (Streak) Hesaplaması
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let newStreak = user.streak;

    if (!user.lastStudyDate) {
      newStreak = 1; // İlk çalışma
    } else {
      const lastDate = new Date(
        user.lastStudyDate.getFullYear(),
        user.lastStudyDate.getMonth(),
        user.lastStudyDate.getDate()
      );
      const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        newStreak += 1; // Dün de çalışmış, seri devam ediyor
      } else if (diffDays > 1) {
        newStreak = 1; // Ara vermiş, seri sıfırlandı
      }
      // diffDays === 0 ise bugün zaten çalışmış, streak aynı kalır
    }

    const [session, updatedUser] = await prisma.$transaction([
      prisma.studySession.create({
        data: {
          duration: sessionDuration,
          xpEarned,
          userId: req.user.userId,
        },
      }),
      prisma.user.update({
        where: { id: req.user.userId },
        data: {
          xp: newXp,
          level: newLevel,
          streak: newStreak,
          lastStudyDate: now,
        },
        select: {
          id: true,
          username: true,
          xp: true,
          level: true,
          streak: true,
          lobbyCode: true,
        },
      }),
    ]);

    res.json({
      message: leveledUp ? `Tebrikler! Seviye ${newLevel} oldun!` : `+${xpEarned} XP kazandın!`,
      xpEarned,
      leveledUp,
      user: updatedUser,
      session,
    });
  } catch (error) {
    console.error('Oturum tamamlama hatası:', error);
    res.status(500).json({ error: 'XP kaydedilemedi.' });
  }
});

// 2. İSTATİSTİKLERİ GETİR (GET /api/game/stats)
router.get('/stats', async (req, res) => {
  try {
    const sessions = await prisma.studySession.findMany({
      where: { userId: req.user.userId },
      orderBy: { completedAt: 'desc' },
      take: 10,
    });

    const totalSessions = await prisma.studySession.count({
      where: { userId: req.user.userId },
    });

    res.json({
      totalSessions,
      recentSessions: sessions,
    });
  } catch (error) {
    console.error('İstatistik hatası:', error);
    res.status(500).json({ error: 'İstatistikler alınamadı.' });
  }
});

// 3. ARKADAŞ LOBİSİNİ GETİR (GET /api/game/lobby)
router.get('/lobby', async (req, res) => {
  try {
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { lobbyCode: true },
    });

    if (!currentUser || !currentUser.lobbyCode) {
      return res.json({ lobbyCode: null, members: [] });
    }

    const members = await prisma.user.findMany({
      where: { lobbyCode: currentUser.lobbyCode },
      orderBy: { xp: 'desc' },
      select: {
        id: true,
        username: true,
        xp: true,
        level: true,
        streak: true,
      },
    });

    res.json({
      lobbyCode: currentUser.lobbyCode,
      members,
    });
  } catch (error) {
    console.error('Lobi getirme hatası:', error);
    res.status(500).json({ error: 'Lobi bilgileri alınamadı.' });
  }
});

// 4. ZAR DESTEKLİ ASENKRON DÜELLO (POST /api/game/duel)
router.post('/duel', async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const attackerId = req.user.userId;
    const defenderId = parseInt(targetUserId);

    if (!defenderId || attackerId === defenderId) {
      return res.status(400).json({ error: 'Geçerli bir rakip seçmelisiniz.' });
    }

    const [attacker, defender] = await Promise.all([
      prisma.user.findUnique({ where: { id: attackerId } }),
      prisma.user.findUnique({ where: { id: defenderId } }),
    ]);

    if (!defender) {
      return res.status(404).json({ error: 'Rakip oyuncu bulunamadı.' });
    }

    // Aynı lobide olma kontrolü
    if (!attacker.lobbyCode || attacker.lobbyCode !== defender.lobbyCode) {
      return res.status(403).json({ error: 'Sadece aynı lobideki arkadaşlarınla düello yapabilirsin.' });
    }

    // Koruma Kalkanı Kontrolü (En az 20 XP şartı)
    if (attacker.xp < 20) {
      return res.status(400).json({ error: 'Düello başlatmak için en az 20 XP sahibi olmalısın.' });
    }
    if (defender.xp < 20) {
      return res.status(400).json({ error: 'Rakibin Koruma Kalkanı aktif (20 XP altı oyunculara saldırılamaz).' });
    }

    // Savaş Matematiği: (Level * 15) + Zar (1 - 40)
    const attackerRoll = Math.floor(Math.random() * 40) + 1;
    const defenderRoll = Math.floor(Math.random() * 40) + 1;

    const attackerPower = attacker.level * 15 + attackerRoll;
    const defenderPower = defender.level * 15 + defenderRoll;

    const attackerWon = attackerPower >= defenderPower;

    // XP Değişimleri
    const attackerNewXp = Math.max(0, attacker.xp + (attackerWon ? 20 : -15));
    const defenderNewXp = Math.max(0, defender.xp + (attackerWon ? -10 : 10));

    const attackerNewLevel = Math.floor(attackerNewXp / 100) + 1;
    const defenderNewLevel = Math.floor(defenderNewXp / 100) + 1;

    // İki oyuncunun XP ve Level'ını tek işlemde (Transaction) güncelle
    const [updatedAttacker, updatedDefender] = await prisma.$transaction([
      prisma.user.update({
        where: { id: attackerId },
        data: { xp: attackerNewXp, level: attackerNewLevel },
        select: { id: true, username: true, xp: true, level: true },
      }),
      prisma.user.update({
        where: { id: defenderId },
        data: { xp: defenderNewXp, level: defenderNewLevel },
        select: { id: true, username: true, xp: true, level: true },
      }),
    ]);

    res.json({
      winner: attackerWon ? updatedAttacker.username : updatedDefender.username,
      attackerWon,
      details: {
        attacker: { username: attacker.username, levelBonus: attacker.level * 15, roll: attackerRoll, totalPower: attackerPower },
        defender: { username: defender.username, levelBonus: defender.level * 15, roll: defenderRoll, totalPower: defenderPower },
      },
      message: attackerWon
        ? `Zafer! ${defender.username} yenildi. +20 XP yağmaladın!`
        : `Bozgun! ${defender.username} savunmayı kazandı. -15 XP kaybettin.`,
      attacker: updatedAttacker,
      defender: updatedDefender,
    });
  } catch (error) {
    console.error('Düello hatası:', error);
    res.status(500).json({ error: 'Düello gerçekleştirilemedi.' });
  }
});

module.exports = router;