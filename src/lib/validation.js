import { z } from 'zod'

export const sessionFormSchema = z.object({
  name: z.string().trim().min(1, 'Nama sesi wajib diisi.').max(40, 'Maksimal 40 karakter.'),
  cooldownDays: z.coerce.number().int().min(0).max(3650),
  cooldownHours: z.coerce.number().int().min(0).max(87600),
  preventSameDay: z.boolean(),
})

export const foodFormSchema = z.object({
  name: z.string().trim().min(1, 'Nama makanan wajib diisi.').max(80, 'Maksimal 80 karakter.'),
  category: z.string().trim().max(40, 'Maksimal 40 karakter.'),
  note: z.string().trim().max(120, 'Maksimal 120 karakter.'),
  weight: z.coerce.number().int().min(1).max(1000),
})

const sessionDataSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  cooldownDays: z.number().int().min(0),
  cooldownHours: z.number().int().min(0),
  preventSameDay: z.boolean(),
  createdAt: z.string().datetime(),
})

const foodDataSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  name: z.string().min(1),
  category: z.string(),
  note: z.string(),
  isActive: z.boolean(),
  weight: z.number().int().min(1),
  createdAt: z.string().datetime(),
})

const pickLogDataSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  foodId: z.string().min(1),
  foodNameSnapshot: z.string().min(1),
  categorySnapshot: z.string(),
  pickedAt: z.string().datetime(),
})

export const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  sessions: z.array(sessionDataSchema),
  foods: z.array(foodDataSchema),
  pickLogs: z.array(pickLogDataSchema),
}).superRefine((data, context) => {
  const sessionIds = new Set(data.sessions.map((session) => session.id))
  const foodById = new Map(data.foods.map((food) => [food.id, food]))
  const sessionNames = new Set()
  const sessionIdSet = new Set()
  const foodIdSet = new Set()
  const logIdSet = new Set()

  data.sessions.forEach((session, index) => {
    const normalizedName = session.name.trim().toLocaleLowerCase()
    if (sessionIdSet.has(session.id) || sessionNames.has(normalizedName)) {
      context.addIssue({
        code: 'custom',
        path: ['sessions', index],
        message: 'ID dan nama sesi harus unik.',
      })
    }
    sessionIdSet.add(session.id)
    sessionNames.add(normalizedName)
  })

  data.foods.forEach((food, index) => {
    if (!sessionIds.has(food.sessionId) || foodIdSet.has(food.id)) {
      context.addIssue({
        code: 'custom',
        path: ['foods', index],
        message: 'ID makanan harus unik dan sesi acuannya harus tersedia.',
      })
    }
    foodIdSet.add(food.id)
  })

  data.pickLogs.forEach((log, index) => {
    const food = foodById.get(log.foodId)
    if (
      !sessionIds.has(log.sessionId) ||
      logIdSet.has(log.id) ||
      (food && food.sessionId !== log.sessionId)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['pickLogs', index],
        message: 'ID riwayat harus unik dan sesi acuannya harus tersedia.',
      })
    }
    logIdSet.add(log.id)
  })
})
