export const getCallingUser = (request) => {
  return {
    username: request?.headers?.['ddi-username'] ?? '',
    displayname: request?.headers?.['ddi-displayname'] ?? ''
  }
}

export const isUserValid = (user) => {
  return (
    user?.username &&
    user?.username !== '' &&
    user?.displayname &&
    user?.displayname !== ''
  )
}
