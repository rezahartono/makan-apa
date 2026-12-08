import { createRxDatabase } from 'rxdb'
import { getRxStorageDexie } from 'rxdb/plugins/storage-dexie'
import { createDefaultFoodRecords } from './defaultFoods'

let databasePromise

const sessionSchema = {
  title: 'session',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 80 },
    name: { type: 'string', maxLength: 40 },
    cooldownDays: { type: 'number', minimum: 0 },
    cooldownHours: { type: 'number', minimum: 0 },
    preventSameDay: { type: 'boolean' },
    createdAt: { type: 'string', format: 'date-time' },
  },
  required: ['id', 'name', 'cooldownDays', 'cooldownHours', 'preventSameDay', 'createdAt'],
  indexes: ['name'],
}

const foodSchema = {
  title: 'food',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 80 },
    sessionId: { type: 'string', maxLength: 80 },
    name: { type: 'string', maxLength: 80 },
    category: { type: 'string', maxLength: 40 },
    note: { type: 'string', maxLength: 120 },
    isActive: { type: 'boolean' },
    weight: { type: 'number', minimum: 1, maximum: 1000 },
    createdAt: { type: 'string', format: 'date-time' },
  },
  required: ['id', 'sessionId', 'name', 'category', 'note', 'isActive', 'weight', 'createdAt'],
  indexes: ['sessionId'],
}

const pickLogSchema = {
  title: 'pick-log',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 80 },
    sessionId: { type: 'string', maxLength: 80 },
    foodId: { type: 'string', maxLength: 80 },
    foodNameSnapshot: { type: 'string', maxLength: 80 },
    categorySnapshot: { type: 'string', maxLength: 40 },
    pickedAt: { type: 'string', format: 'date-time' },
  },
  required: ['id', 'sessionId', 'foodId', 'foodNameSnapshot', 'categorySnapshot', 'pickedAt'],
  indexes: ['sessionId', 'foodId', 'pickedAt'],
}

export function createId() {
  return crypto.randomUUID()
}

async function insertDefaultFoods(database, sessionId, createdAt) {
  const result = await database.foods.bulkInsert(
    createDefaultFoodRecords(sessionId, createdAt, createId),
  )

  if (result.error.length) {
    throw new Error(`Tidak semua makanan awal berhasil disimpan (${result.error.length} gagal).`)
  }
}

export async function getDatabase() {
  if (!databasePromise) {
    databasePromise = (async () => {
      const database = await createRxDatabase({
        name: 'makanapa',
        storage: getRxStorageDexie(),
        multiInstance: true,
        eventReduce: true,
      })

      await database.addCollections({
        sessions: { schema: sessionSchema },
        foods: { schema: foodSchema },
        pickLogs: { schema: pickLogSchema },
      })

      const sessions = await database.sessions.find().exec()
      if (sessions.length === 0) {
        const now = new Date().toISOString()
        const sessionId = createId()
        const sessionDocument = await database.sessions.insert({
          id: sessionId,
          name: 'Makan Siang',
          cooldownDays: 0,
          cooldownHours: 0,
          preventSameDay: true,
          createdAt: now,
        })

        try {
          await insertDefaultFoods(database, sessionId, now)
        } catch (error) {
          const documents = await database.foods.find({ selector: { sessionId } }).exec()
          await Promise.all([...documents, sessionDocument].map((document) => document.remove()))
          throw error
        }
      }

      return database
    })().catch((error) => {
      databasePromise = undefined
      throw new Error(
        `Database lokal tidak dapat dibuka. Periksa dukungan IndexedDB dan ruang penyimpanan browser. ${error.message}`,
        { cause: error },
      )
    })
  }

  return databasePromise
}

export async function getSessions() {
  const database = await getDatabase()
  const documents = await database.sessions.find().exec()
  return documents.map((document) => document.toJSON()).sort((a, b) => a.name.localeCompare(b.name))
}

export async function getFoods(sessionId) {
  const database = await getDatabase()
  const documents = await database.foods.find({ selector: { sessionId } }).exec()
  return documents.map((document) => document.toJSON()).sort((a, b) => a.name.localeCompare(b.name))
}

export async function getPickLogs(sessionId) {
  const database = await getDatabase()
  const documents = await database.pickLogs.find({ selector: { sessionId } }).exec()
  return documents
    .map((document) => document.toJSON())
    .sort((a, b) => new Date(b.pickedAt) - new Date(a.pickedAt))
}

export async function addSession(values) {
  const database = await getDatabase()
  const createdAt = new Date().toISOString()
  const session = {
    id: createId(),
    ...values,
    createdAt,
  }
  await database.sessions.insert(session)
  try {
    await insertDefaultFoods(database, session.id, createdAt)
  } catch (error) {
    const [foodDocuments, sessionDocument] = await Promise.all([
      database.foods.find({ selector: { sessionId: session.id } }).exec(),
      database.sessions.findOne(session.id).exec(),
    ])
    const documents = sessionDocument ? [...foodDocuments, sessionDocument] : foodDocuments
    await Promise.all(documents.map((document) => document.remove()))
    throw new Error(
      `Sesi "${session.name}" tidak dapat dibuat karena makanan awal gagal disimpan: ${error.message}`,
      { cause: error },
    )
  }
  return session
}

export async function updateSession(id, values) {
  const database = await getDatabase()
  const document = await database.sessions.findOne(id).exec()
  if (!document) {
    throw new Error('Sesi tidak ditemukan.')
  }
  await document.incrementalPatch(values)
}

export async function duplicateSession(session, copyName) {
  const database = await getDatabase()
  const sessionId = createId()
  const copy = {
    ...session,
    id: sessionId,
    name: copyName,
    createdAt: new Date().toISOString(),
  }
  await database.sessions.insert(copy)

  const foods = await getFoods(session.id)
  if (foods.length) {
    await database.foods.bulkInsert(
      foods.map((food) => ({
        ...food,
        id: createId(),
        sessionId,
        createdAt: new Date().toISOString(),
      })),
    )
  }

  return copy
}

export async function deleteSession(id) {
  const database = await getDatabase()
  const [foods, logs, session] = await Promise.all([
    database.foods.find({ selector: { sessionId: id } }).exec(),
    database.pickLogs.find({ selector: { sessionId: id } }).exec(),
    database.sessions.findOne(id).exec(),
  ])
  if (!session) {
    throw new Error('Sesi tidak ditemukan.')
  }
  await Promise.all([...foods, ...logs, session].map((document) => document.remove()))
}

export async function addFood(sessionId, values) {
  const database = await getDatabase()
  const food = {
    id: createId(),
    sessionId,
    ...values,
    isActive: true,
    createdAt: new Date().toISOString(),
  }
  await database.foods.insert(food)
  return food
}

export async function updateFood(id, values) {
  const database = await getDatabase()
  const document = await database.foods.findOne(id).exec()
  if (!document) {
    throw new Error('Makanan tidak ditemukan.')
  }
  await document.incrementalPatch(values)
}

export async function deleteFood(id) {
  const database = await getDatabase()
  const document = await database.foods.findOne(id).exec()
  if (!document) {
    throw new Error('Makanan tidak ditemukan.')
  }
  await document.remove()
}

export async function addPickLog(sessionId, food) {
  const database = await getDatabase()
  const log = {
    id: createId(),
    sessionId,
    foodId: food.id,
    foodNameSnapshot: food.name,
    categorySnapshot: food.category,
    pickedAt: new Date().toISOString(),
  }
  await database.pickLogs.insert(log)
  return log
}

export async function deletePickLog(id) {
  const database = await getDatabase()
  const document = await database.pickLogs.findOne(id).exec()
  if (!document) {
    throw new Error('Riwayat pilihan tidak ditemukan.')
  }
  await document.remove()
}

export async function exportData() {
  const database = await getDatabase()
  const [sessions, foods, pickLogs] = await Promise.all([
    database.sessions.find().exec(),
    database.foods.find().exec(),
    database.pickLogs.find().exec(),
  ])

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    sessions: sessions.map((document) => document.toJSON()),
    foods: foods.map((document) => document.toJSON()),
    pickLogs: pickLogs.map((document) => document.toJSON()),
  }
}

export async function importData(data) {
  const database = await getDatabase()
  const collections = [database.pickLogs, database.foods, database.sessions]
  for (const collection of collections) {
    const documents = await collection.find().exec()
    await Promise.all(documents.map((document) => document.remove()))
  }

  if (data.sessions.length) {
    const result = await database.sessions.bulkInsert(data.sessions)
    if (result.error.length) {
      throw new Error(`Tidak semua sesi berhasil dipulihkan (${result.error.length} gagal).`)
    }
  }
  if (data.foods.length) {
    const result = await database.foods.bulkInsert(data.foods)
    if (result.error.length) {
      throw new Error(`Tidak semua makanan berhasil dipulihkan (${result.error.length} gagal).`)
    }
  }
  if (data.pickLogs.length) {
    const result = await database.pickLogs.bulkInsert(data.pickLogs)
    if (result.error.length) {
      throw new Error(`Tidak semua riwayat berhasil dipulihkan (${result.error.length} gagal).`)
    }
  }
}
