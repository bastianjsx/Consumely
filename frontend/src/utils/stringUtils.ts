export const capitalizeWords = (str: string): string => {
  if (!str) return ''
  return str.replace(/(^|[\s\-/({[.(&])([a-z])/g, (_, boundary, letter) => boundary + letter.toUpperCase())
}
