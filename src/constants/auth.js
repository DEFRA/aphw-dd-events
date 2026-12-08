export const scopes = {
  admin: 'Dog.Index.Admin',
  standard: 'Dog.Index.Standard',
  enforcement: 'Dog.Index.Enforcement',
  internal: ['Dog.Index.Admin', 'Dog.Index.Standard'],
  all: ['Dog.Index.Admin', 'Dog.Index.Standard', 'Dog.Index.Enforcement']
}
