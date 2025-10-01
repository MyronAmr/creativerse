import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const fromSnakeCase = <T extends Record<string, any>>(
  obj: Record<string, any>
): T => {
  if (!obj) return obj
  const newObj: Record<string, any> = {}
  for (const key in obj) {
    const newKey = key.replace(/_([a-z])/g, (g) => g[1].toUpperCase())
    newObj[newKey] = obj[key]
  }
  return newObj as T
}

export const toSnakeCase = <T extends Record<string, any>>(
  obj: Record<string, any>
): T => {
  if (!obj) return obj
  const newObj: Record<string, any> = {}
  for (const key in obj) {
    const newKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
    newObj[newKey] = obj[key]
  }
  return newObj as T
}
