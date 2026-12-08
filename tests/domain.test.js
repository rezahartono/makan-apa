import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getAvailability,
  getLocalDateKey,
  getWheelRotationTarget,
  getWheelSegments,
  weightedPick,
} from '../src/lib/domain.js'
import { createDefaultFoodRecords } from '../src/lib/defaultFoods.js'

test('same-day protection holds a food until the next local midnight', () => {
  const now = new Date(2026, 11, 8, 23, 45)
  const pickedAt = new Date(2026, 11, 8, 9, 0)
  const food = { id: 'food-1', isActive: true }
  const session = { preventSameDay: true, cooldownDays: 0, cooldownHours: 0 }

  const availability = getAvailability(food, [{ foodId: food.id, pickedAt }], session, now)

  assert.equal(availability.eligible, false)
  assert.equal(getLocalDateKey(availability.availableAt), '2026-12-09')
})

test('the longer configured cooldown wins over the shorter one', () => {
  const pickedAt = new Date(2026, 5, 1, 10)
  const now = new Date(2026, 5, 2, 20)
  const food = { id: 'food-2', isActive: true }
  const session = { preventSameDay: false, cooldownDays: 1, cooldownHours: 48 }
  const availability = getAvailability(food, [{ foodId: food.id, pickedAt }], session, now)

  assert.equal(availability.eligible, false)
  assert.equal(availability.availableAt.getTime(), pickedAt.getTime() + 48 * 60 * 60 * 1000)
  assert.equal(
    getAvailability(food, [{ foodId: food.id, pickedAt }], session, new Date(pickedAt.getTime() + 49 * 60 * 60 * 1000)).eligible,
    true,
  )
})

test('weighted pick and wheel segments use the same weight distribution', () => {
  const foods = [
    { id: 'one', weight: 1 },
    { id: 'two', weight: 3 },
  ]
  const segments = getWheelSegments(foods)

  assert.equal(weightedPick(foods, () => 0.6).id, 'two')
  assert.equal(segments[0].startAngle, 0)
  assert.equal(segments[1].startAngle, 90)
  assert.equal(segments[1].endAngle, 360)
})

test('the selected segment center lands under the fixed top pointer', () => {
  const segmentMiddleAngle = 157.5
  const currentRotation = 723
  const targetRotation = getWheelRotationTarget(currentRotation, segmentMiddleAngle)

  assert.equal((segmentMiddleAngle + targetRotation) % 360, 0)
  assert.ok(targetRotation - currentRotation >= 360 * 6)
})

test('new sessions receive active default foods associated with that session', () => {
  let nextId = 0
  const records = createDefaultFoodRecords(
    'session-1',
    '2026-12-08T10:00:00.000Z',
    () => `food-${++nextId}`,
  )

  assert.equal(records.length, 5)
  assert.ok(records.every((food) => food.sessionId === 'session-1' && food.isActive))
  assert.equal(new Set(records.map((food) => food.id)).size, records.length)
})
