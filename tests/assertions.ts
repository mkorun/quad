import assert from 'node:assert/strict'

export const assertIncludes = (actual: string | readonly string[], expected: string): void => {
	assert.ok(actual.includes(expected), `Expected ${JSON.stringify(actual)} to include ${JSON.stringify(expected)}`)
}

export const assertExcludes = (actual: string, unexpected: string): void => {
	assert.ok(!actual.includes(unexpected), `Expected ${JSON.stringify(actual)} to exclude ${JSON.stringify(unexpected)}`)
}
