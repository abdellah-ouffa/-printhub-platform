export function submissionContent(data: FormData): string {
  const entries = [...data.entries()].flatMap(([name, value]) => {
    if (typeof value === 'string') return [[name, value]]
    if (value.name === '' && value.size === 0) return []
    return [[name, value.name, value.size, value.type, value.lastModified]]
  })
  return JSON.stringify(entries)
}
