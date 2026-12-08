const rangeFilter = (partitionKey, fromDate, toDate) => {
  const rowKey = {}
  if (fromDate) {
    rowKey.$gt = fromDate
  }
  if (toDate) {
    rowKey.$lt = toDate
  }

  return Object.keys(rowKey).length
    ? { partitionKey, rowKey }
    : { partitionKey }
}

export const constructSearchFilter = (pks, fromDate, toDate) => {
  const localFromDate = fromDate ?? ''
  const localToDate = toDate ?? ''
  const ranges = pks.map((pk) => {
    // A 'like' query achieved by using a range of 'string1 to string2' where string2 has its last character's code incremented by 1
    const lowerLimit = `${pk.trim().toLowerCase()}|${localFromDate}`
    const upperLimit = `${pk.trim().toLowerCase()}|${localToDate}`
    const upperLimitShifted =
      upperLimit.substring(0, upperLimit.length - 1) +
      String.fromCharCode(upperLimit.charCodeAt(upperLimit.length - 1) + 1)
    return { rowKey: { $gte: lowerLimit, $lt: upperLimitShifted } }
  })

  return { partitionKey: 'search', $or: ranges }
}

export const constructDateFilter = (_pk, fromDate, toDate) =>
  rangeFilter('date', fromDate, toDate)

export const constructDogFilter = (pk, fromDate, toDate) =>
  rangeFilter(`dog_${pk.toUpperCase()}`, fromDate, toDate)

export const constructOwnerFilter = (pk, fromDate, toDate) =>
  rangeFilter(`owner_${pk.toUpperCase()}`, fromDate, toDate)

export const constructUserFilter = (pk, fromDate, toDate) =>
  rangeFilter(`user_${pk.toLowerCase()}`, fromDate, toDate)

export const constructLoginFilter = (_pk, fromDate, toDate) =>
  rangeFilter('login', fromDate, toDate)
