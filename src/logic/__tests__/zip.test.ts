import { describe, it, expect } from 'vitest'
import { crc32, makeZip } from '../zip'

describe('makeZip', () => {
  it('crc32 matches the known value for "hello"', () => {
    expect(crc32(new TextEncoder().encode('hello'))).toBe(0x3610a686)
  })
  it('writes a ZIP with one local header per file and an end record', () => {
    const z = makeZip([{ name: 'a.txt', text: 'hello' }, { name: 'b.txt', text: 'world' }])
    const v = new DataView(z.buffer, z.byteOffset, z.byteLength)
    expect(v.getUint32(0, true)).toBe(0x04034b50)
    const end = z.byteLength - 22
    expect(v.getUint32(end, true)).toBe(0x06054b50)
    expect(v.getUint16(end + 10, true)).toBe(2)
    expect(new TextDecoder().decode(z)).toContain('a.txt')
  })
})
