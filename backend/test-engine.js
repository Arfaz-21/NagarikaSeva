const assert = require('assert')
const { matchSchemes } = require('./src/engine/matchSchemes')
const fs = require('fs')
const path = require('path')

const rawData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'src/data/schemes.json'), 'utf8')
)
const schemes = rawData.schemes

const profile = {
  gender: 'female',
  age: 30,
  state: 'KA',
  area: 'rural',
  socialCategory: 'general',
  minority: false,
  disability: false,
  student: false,
  occupation: 'farmer',
  bpl: true
}

const results = matchSchemes(profile, schemes)
assert(results.length > 0, 'Should return scored schemes')
console.log('Backend engine test passed successfully! Scored schemes:', results.length)
