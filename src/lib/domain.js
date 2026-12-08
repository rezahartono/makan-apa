export function getLocalDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function getAvailability(food, pickLogs, session, now = new Date()) {
  if (!food.isActive) {
    return { eligible: false, availableAt: null, reason: 'Nonaktif' }
  }

  const lastPick = pickLogs
    .filter((log) => log.foodId === food.id)
    .reduce((latest, log) => {
      const timestamp = new Date(log.pickedAt)
      return !latest || timestamp > latest ? timestamp : latest
    }, null)

  if (!lastPick) {
    return { eligible: true, availableAt: null, reason: '' }
  }

  let availableAt = null
  let reason = ''

  if (session.preventSameDay && getLocalDateKey(lastPick) === getLocalDateKey(now)) {
    availableAt = new Date(lastPick)
    availableAt.setHours(24, 0, 0, 0)
    reason = 'Sudah dipilih hari ini'
  }

  const cooldownMs =
    Math.max(
      Number(session.cooldownDays || 0) * 24 * 60 * 60 * 1000,
      Number(session.cooldownHours || 0) * 60 * 60 * 1000,
    )

  if (cooldownMs > 0) {
    const cooldownEnd = new Date(lastPick.getTime() + cooldownMs)
    if (!availableAt || cooldownEnd > availableAt) {
      availableAt = cooldownEnd
      reason = 'Sedang dalam cooldown'
    }
  }

  const eligible = !availableAt || now >= availableAt
  return {
    eligible,
    availableAt: eligible ? null : availableAt,
    reason: eligible ? '' : reason,
  }
}

export function weightedPick(foods, random = Math.random) {
  const totalWeight = foods.reduce(
    (total, food) => total + Math.max(1, Number(food.weight) || 1),
    0,
  )

  if (!foods.length || totalWeight <= 0) {
    return null
  }

  let target = random() * totalWeight
  for (const food of foods) {
    target -= Math.max(1, Number(food.weight) || 1)
    if (target < 0) {
      return food
    }
  }

  return foods[foods.length - 1]
}

export function getWheelSegments(foods) {
  const totalWeight = foods.reduce(
    (total, food) => total + Math.max(1, Number(food.weight) || 1),
    0,
  )
  let startAngle = 0

  return foods.map((food) => {
    const angle = totalWeight
      ? (Math.max(1, Number(food.weight) || 1) / totalWeight) * 360
      : 0
    const segment = {
      food,
      startAngle,
      endAngle: startAngle + angle,
      middleAngle: startAngle + angle / 2,
    }
    startAngle += angle
    return segment
  })
}

export function getWheelRotationTarget(currentRotation, segmentMiddleAngle, fullTurns = 6) {
  const desiredAngle = ((360 - segmentMiddleAngle) % 360 + 360) % 360
  const difference = ((desiredAngle - (currentRotation % 360)) % 360 + 360) % 360
  return currentRotation + 360 * fullTurns + difference
}

export function formatAvailability(availableAt, now = new Date()) {
  if (!availableAt) {
    return ''
  }

  const remainingMs = Math.max(0, availableAt.getTime() - now.getTime())
  const minutes = Math.ceil(remainingMs / 60000)
  const days = Math.floor(minutes / (60 * 24))
  const hours = Math.floor((minutes % (60 * 24)) / 60)
  const remainder = minutes % 60

  if (days) {
    return `Tersedia lagi dalam ${days} hari${hours ? ` ${hours} jam` : ''}`
  }
  if (hours) {
    return `Tersedia lagi dalam ${hours} jam${remainder ? ` ${remainder} menit` : ''}`
  }
  return `Tersedia lagi dalam ${Math.max(1, remainder)} menit`
}
