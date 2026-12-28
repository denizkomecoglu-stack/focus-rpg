const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Aynı rakibe karşı bekleme süresi (5 dakika)
const DUEL_COOLDOWN_MS = 5 * 60 * 1000;
const duelCooldowns = new Map();

router.use(authMiddleware);

// 1. POMODORO TAMAMLA, XP VE GÜNLÜK SERİ (STREAK) KAZAN (POST /api/game/complete-session)
router.post('/complete-session', async (req, res) => {
  try {
    const { duration, tabProtection = true } = req.body;
    const parsedDuration = parseInt(duration, 10) || 25;
    const sessionDuration = Math.min(120, Math.max(10, parsedDuration));
    const xpRate = tabProtection === false ? 1 : 2; // Strict: 2 XP/min, Relaxed: 1 XP/min
    const xpEarned = sessionDuration * xpRate;

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found.'});
    }

    const newXp = user.xp + xpEarned;
    const newLevel = Math.floor(newXp / 100) + 1;
    const leveledUp = newLevel > user.level;

    // Günlük Seri (Streak) Hesaplaması
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let newStreak = user.streak;

    if (!user.lastStudyDate) {
      newStreak = 1;
    } else {
      const lastDate = new Date(
        user.lastStudyDate.getFullYear(),
        user.lastStudyDate.getMonth(),
        user.lastStudyDate.getDate()
      );
      const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        newStreak += 1;
      } else if (diffDays > 1) {
        newStreak = 1;
      }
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
      message: leveledUp
        ? `Leveled up! You're now level ${newLevel} !`
        : `+${xpEarned} XP earned!`,
      xpEarned,
      leveledUp,
      user: updatedUser,
      session,
    });
  } catch (error) {
    console.error('Session completion error:', error);
    res.status(500).json({ error: 'XP could not be saved.' });
  }
});

// 2. STATISTICS GET (GET /api/game/stats)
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
    console.error('Statistics error:', error);
    res.status(500).json({ error: 'Could not fetch statistics.' });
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
    console.error('Lobby fetching error:', error);
    res.status(500).json({ error: 'Could not fetch lobby information.' });
  }
});

// 4. DENGELENMİŞ ZAR DESTEKLİ ASENKRON DÜELLO (POST /api/game/duel)
router.post('/duel', async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const attackerId = req.user.userId;
    const defenderId = parseInt(targetUserId, 10);

    if (!defenderId || attackerId === defenderId) {
      return res.status(400).json({ error: 'Please select a valid opponent.' });
    }

    // Anti-Farm Katmanı 2: Aynı rakibe karşı bekleme süresi kontrolü
    const cooldownKey = `${attackerId}-${defenderId}`;
    const lastDuelTime = duelCooldowns.get(cooldownKey);
    if (lastDuelTime) {
      const elapsed = Date.now() - lastDuelTime;
      if (elapsed < DUEL_COOLDOWN_MS) {
        const remainingSec = Math.ceil((DUEL_COOLDOWN_MS - elapsed) / 1000);
        const mins = Math.floor(remainingSec / 60);
        const secs = remainingSec % 60;
        const timeText = mins > 0 ? `${mins} min ${secs} sec` : `${secs} sec`;
        return res.status(429).json({
          error: `You need to wait ${timeText} before attacking again.`,
        });
      }
    }

    const [attacker, defender] = await Promise.all([
      prisma.user.findUnique({ where: { id: attackerId } }),
      prisma.user.findUnique({ where: { id: defenderId } }),
    ]);

    if (!defender) {
      return res.status(404).json({ error: 'Opponent not found.' });
    }

    if (!attacker.lobbyCode || attacker.lobbyCode !== defender.lobbyCode) {
      return res.status(403).json({
        error: 'You can only duel with friends in the same lobby.',
      });
    }

    // Koruma Kalkanı Kontrolü (En az 20 XP şartı)
    if (attacker.xp < 20) {
      return res.status(400).json({
        error: 'You need at least 20 XP to start a duel.',
      });
    }
    if (defender.xp < 20) {
      return res.status(400).json({
        error: 'Your opponent\'s shield is active (players with less than 20 XP cannot be attacked).',
      });
    }

    // Savaş Matematiği: (Level * 7) + min(Streak * 3, 15) + Zar (1 - 100)
    const attackerLevelBonus = attacker.level * 7;
    const defenderLevelBonus = defender.level * 7;

    const attackerStreakBonus = Math.min((attacker.streak || 0) * 3, 15);
    const defenderStreakBonus = Math.min((defender.streak || 0) * 3, 15);

    const attackerRoll = Math.floor(Math.random() * 100) + 1;
    const defenderRoll = Math.floor(Math.random() * 100) + 1;

    const attackerPower = attackerLevelBonus + attackerStreakBonus + attackerRoll;
    const defenderPower = defenderLevelBonus + defenderStreakBonus + defenderRoll;

    const attackerWon = attackerPower >= defenderPower;

    // Anti-Farm Katmanı 1: Sıfır Toplamlı Asimetrik XP Transferi
    const winner = attackerWon ? attacker : defender;
    const loser = attackerWon ? defender : attacker;
    const winnerLead = winner.level - loser.level;

    let baseTransfer = 15;
    if (winnerLead > 0) {
      // Favori kazandı -> Seviye farkı büyüdükçe ödül düşer (min 5 XP)
      baseTransfer = Math.max(5, 15 - winnerLead * 3);
    } else if (winnerLead < 0) {
      // Sürpriz zafer -> Seviye farkı büyüdükçe ödül artar (maks 30 XP)
      baseTransfer = Math.min(30, 15 + Math.abs(winnerLead) * 4);
    }

    // Enflasyonu önlemek için transfer miktarı kaybedenin elindeki XP'yi aşamaz
    const xpTransfer = Math.min(loser.xp, baseTransfer);

    const attackerNewXp = attackerWon
      ? attacker.xp + xpTransfer
      : attacker.xp - xpTransfer;
    const defenderNewXp = attackerWon
      ? defender.xp - xpTransfer
      : defender.xp + xpTransfer;

    const attackerNewLevel = Math.floor(attackerNewXp / 100) + 1;
    const defenderNewLevel = Math.floor(defenderNewXp / 100) + 1;

    const [updatedAttacker, updatedDefender] = await prisma.$transaction([
      prisma.user.update({
        where: { id: attackerId },
        data: { xp: attackerNewXp, level: attackerNewLevel },
        select: { id: true, username: true, xp: true, level: true, streak: true },
      }),
      prisma.user.update({
        where: { id: defenderId },
        data: { xp: defenderNewXp, level: defenderNewLevel },
        select: { id: true, username: true, xp: true, level: true, streak: true },
      }),
    ]);

    // Bekleme süresini kaydet
    duelCooldowns.set(cooldownKey, Date.now());

    const isUpset = winnerLead < 0;
    const message = attackerWon
      ? isUpset
        ? `Big surprise! You defeated the stronger ${defender.username}. +${xpTransfer} XP gained!`
        : `Victory! You defeated ${defender.username}. +${xpTransfer} XP gained!`
      : `Defeat! ${defender.username} defended successfully. -${xpTransfer} XP lost.`;

    res.json({
      winner: attackerWon ? updatedAttacker.username : updatedDefender.username,
      attackerWon,
      xpTransfer,
      isUpset,
      details: {
        attacker: {
          username: attacker.username,
          levelBonus: attackerLevelBonus,
          streakBonus: attackerStreakBonus,
          roll: attackerRoll,
          totalPower: attackerPower,
        },
        defender: {
          username: defender.username,
          levelBonus: defenderLevelBonus,
          streakBonus: defenderStreakBonus,
          roll: defenderRoll,
          totalPower: defenderPower,
        },
      },
      message,
      attacker: updatedAttacker,
      defender: updatedDefender,
    });
  } catch (error) {
    console.error('Duel error:', error);
    res.status(500).json({ error: 'Could not initiate duel.' });
  }
});

module.exports = router;
