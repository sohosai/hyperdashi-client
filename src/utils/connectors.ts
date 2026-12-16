import type { Connector } from '@/types'

export type ConnectorGender = '' | 'male' | 'female'

export function connectorKey(value: string) {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function connectorSearchKey(value: string) {
  return connectorKey(value).replace(/[\s-]+/g, '')
}

export function connectorMatches(port: Pick<Connector, 'name' | 'description'>, term: string) {
  const key = connectorSearchKey(term)
  return connectorSearchKey(port.name).includes(key) || connectorSearchKey(port.description ?? '').includes(key)
}

// Item records store the original names, not foreign keys to the connector catalog.
// Read only a trailing qualifier. A literal "male" substring can be part of "female".
export function splitConnector(value: string): { name: string; gender: ConnectorGender } {
  const text = value.trim()
  const suffix = /[\s(（_-]*(オス|メス|♂|♀|female|male)[)）]?$/i.exec(text)
  if (!suffix?.index) return { name: text, gender: '' }
  const gender = /^(メス|♀|female)$/i.test(suffix[1]) ? 'female' : 'male'
  return { name: text.slice(0, suffix.index), gender }
}

export function withGender(value: string, gender: ConnectorGender) {
  const current = splitConnector(value)
  if (gender === current.gender) return value
  if (!gender) return current.name
  return current.name + (gender === 'male' ? ' オス' : ' メス')
}

function endpointKey(value: string) {
  const { name, gender } = splitConnector(value)
  return connectorKey(name) + '\0' + gender
}

// A cable may have two identical ends. Preserve multiplicity when comparing.
export function sameConnectors(left: string[], right: string[]) {
  if (left.length !== right.length) return false
  const sortedRight = right.map(endpointKey).sort()
  return left.map(endpointKey).sort().every((key, index) => key === sortedRight[index])
}
