import { readBaseline } from '../baseline.js'
import { bundle } from '../../tools/build.mjs'
import { readFileSync } from 'node:fs'
import { readContent } from '../../tools/content.mjs'
import assert from 'node:assert/strict'

// The production build has already validated every installed extension.
// Fixture builds let the browser suite import example IDs even after --write.
const baseline = readBaseline()
await bundle(baseline, 'dist/qa')
if (JSON.stringify(baseline) === JSON.stringify(readContent())) {
  for (const file of ['index.html', 'scale.html']) {
    assert.deepEqual(readFileSync('dist/' + file), readFileSync('dist/qa/' + file))
  }
  console.log('Fixtures are identical to the production game and size viewer.')
}
