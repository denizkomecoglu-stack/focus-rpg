const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Must logged in for all routes
router.use(authMiddleware);

//List tasks (GET /api/tasks)
router.get('/', async (req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { userId: req.user.userId }, //Fetch only the student who logged in and his tasks
      orderBy: { createdAt: 'desc' },     //Newest tasks on top
    });
    res.json(tasks);
  } catch (error) {
    console.error('Listing error:', error);
    res.status(500).json({ error: 'Tasks couldnt fetched.' });
  }
});

//Add new task (POST /api/tasks)
router.post('/', async (req, res) => {
  try {
    const { title } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Task title cannot be empty.' });
    }

    const newTask = await prisma.task.create({
      data: {
        title: title.trim(),
        userId: req.user.userId, //(Foreign Key)
      },
    });

    res.status(201).json(newTask);
  } catch (error) {
    console.error('List error:', error);
    res.status(500).json({ error: 'Task couldnt added.' });
  }
});

//Update task (PUT /api/tasks/:id)
router.put('/:id', async (req, res) => {
  try {
    // conver the string id to integer
    const taskId = parseInt(req.params.id);
    const { title, isCompleted } = req.body;

    // is this task really belong to this student?
    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, userId: req.user.userId },
    });

    if (!existingTask) {
      return res.status(404).json({ error: 'Task coulndt found.' });
    }

    //xp değişimini hesapla
    let xpChange = 0;
    if (isCompleted !== undefined && isCompleted !== existingTask.isCompleted) {
      xpChange = isCompleted ? 15 : -15;
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        title: title !== undefined ? title : existingTask.title,
        isCompleted: isCompleted !== undefined ? isCompleted : existingTask.isCompleted,
      },
    });

    //eğer xp değişimi varsa kullanıcıyıda güncelle
    let updateUser = null;
    if (xpChange !== 0) {
      const user = await prisma.user.findUnique ({ where: { id: req.user.userId } });
      const newXp = Math.max(0, user.xp + xpChange); //xp asla 0 ın altına düşmez
      const newLevel = Math.floor(newXp / 100) + 1;

      updateUser = await prisma.user.update({
        where: { id: req.user.userId },
        data: { xp: newXp, level: newLevel},
        select: { id: true, username: true, xp: true, level: true },
      });
    }

    res.json({
      task: updatedTask,
      xpChange,
      user: updateUser,
    });
  } catch (error) {
    console.error('Task update error:', error);
    res.status(500).json({ error: 'Task couldnt updated.' });
  }
});

//Delete task (DELETE /api/tasks/:id)
router.delete('/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);

    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, userId: req.user.userId },
    });

    if (!existingTask) {
      return res.status(404).json({ error: 'Task couldnt found.' });
    }

    await prisma.task.delete({
      where: { id: taskId },
    });

    res.json({ message: 'Task deleted.' });
  } catch (error) {
    console.error('Task error:', error);
    res.status(500).json({ error: 'Task couldnt deleted.' });
  }
});

module.exports = router;