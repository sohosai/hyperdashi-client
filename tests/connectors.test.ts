import { test, expect } from 'bun:test'
import { connectorKey, connectorMatches, splitConnector, sameConnectors, withGender } from '../src/utils/connectors'

test('an English female suffix is not consumed as male, and legacy labels remain readable', () => {
  expect(splitConnector('HDMI Female')).toEqual({ name: 'HDMI', gender: 'female' })
  expect(splitConnector('HDMI (female)')).toEqual({ name: 'HDMI', gender: 'female' })
  expect(splitConnector('USB Type-C Male')).toEqual({ name: 'USB Type-C', gender: 'male' })
  expect(splitConnector('LAN(RJ45)オス')).toEqual({ name: 'LAN(RJ45)', gender: 'male' })
  expect(splitConnector('HDMI♀')).toEqual({ name: 'HDMI', gender: 'female' })
  expect(splitConnector('USB-C')).toEqual({ name: 'USB-C', gender: '' })
  expect(splitConnector('オススメ端子').name).toBe('オススメ端子')
})

test('choosing a terminal type replaces only its suffix and is reversible', () => {
  expect(withGender('USB-C Female', 'male')).toBe('USB-C オス')
  expect(withGender('USB-C オス', '')).toBe('USB-C')
  expect(withGender('XLR', 'female')).toBe('XLR メス')
  expect(withGender('RJ45 (Female)', 'female')).toBe('RJ45 (Female)')
})

test('connector matching considers both physical ends and ignores their ordering', () => {
  expect(sameConnectors(['USB-C', 'HDMI メス'], ['HDMI Female', 'USB-C'])).toBe(true)
  expect(sameConnectors(['USB-C', 'USB-C'], ['USB-C'])).toBe(false)
  expect(sameConnectors(['HDMI ♂'], ['HDMI Female'])).toBe(false)
  expect(sameConnectors(['HDMI'], ['HDMI メス'])).toBe(false)
})

test('master search finds descriptions and Japanese keyboard variants', () => {
  const port = { name: 'USB-C', description: 'USB Type-C端子' }
  expect(connectorKey(' ＨＤＭＩ ')).toBe(connectorKey('hdmi'))
  expect(connectorMatches(port, 'ＵＳＢ　Ｃ')).toBe(true)
  expect(connectorMatches(port, 'type c')).toBe(true)
  expect(connectorMatches(port, 'USB-A')).toBe(false)
  expect(connectorMatches({ name: 'BNC' }, 'bnc')).toBe(true)
})
