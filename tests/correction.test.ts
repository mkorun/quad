import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import htmlFmt from '../index.ts'
import { readFileSync } from 'node:fs'
import { assertExcludes, assertIncludes } from './assertions.ts'

describe('last review: character references at a wrap', () => {
	for (const reference of ['&#8203;', '&#x200B;', '&#X200b', '&#8203']) {
		it(`keeps a space next to encoded U+200B ${reference}, also across inline tags`, () => {
			const inputs = [
				`<p>aaaaaaaaaaaaaaaaaaaa${reference} b</p>`,
				`<p>aaaaaaaaaaaaaaaaaaaa <span>${reference}y</span></p>`,
				`<p><span>aaaaaaaaaaaaaaaaaaaa${reference}</span> <span>b</span></p>`,
			]
			for (const input of inputs) {
				const output = htmlFmt(input, { lineWrap: 20 })
				assertIncludes(output, input.slice(3, -4))
				assert.equal(htmlFmt(output, { lineWrap: 20 }), output)
			}
		})
	}
	it('keeps a space between numeric wide characters, also across inline tags', () => {
		for (const [left, right] of [['&#x4E00;', '&#19968;'], ['一', '&#x4E00;'], ['&#x4E00;', '一'], ['&#x20000;', '&#131072;']]) {
			for (const content of [`aaaaaaaaaaaaaaaaaaaa${left} ${right}`, `aaaaaaaaaaaaaaaaaaaa${left} <span>${right}</span>`]) {
				assertIncludes(htmlFmt(`<p>${content}</p>`, { lineWrap: 20 }), content)
			}
		}
	})
	it('conservatively keeps spaces next to named references', () => {
		assertIncludes(htmlFmt('<p>aaaaaaaaaaaaaaaaaaaa&copy; b</p>', { lineWrap: 20 }), 'aaaaaaaaaaaaaaaaaaaa&copy; b')
	})
	it('still wraps next to a narrow numeric reference and after a reference followed by text', () => {
		for (const text of ['aaaaaaaaaaaaaaaaaaaa&#65;', 'aaaaaaaaaaaaaaaaaaaa&#8203;x']) {
			assertIncludes(htmlFmt(`<p>${text} b</p>`, { lineWrap: 20 }), text + '\n')
		}
	})
})

describe('last review: uncertain verbatim boundaries preserve the entire input', () => {
	it('does not resume formatting inside a script after an over-long foreign region', () => {
		const input = '<pre><svg></pre><script>const x = "</svg></pre><P>A  B</P>";</script>'
		assert.equal(htmlFmt(input), input)
	})
	it('does not add rendered whitespace after an over-long foreign region', () => {
		const input = '<pre><svg></pre>a</svg></pre>b'
		assert.equal(htmlFmt(input), input)
	})
	it('discards earlier formatting and comment removal when an inner region crosses an outer end', () => {
		for (const content of [
			'<pre><svg></pre>a</svg></pre>b',
			'<listing><math></listing>a</math></listing>b',
			'<svg><foreignObject>a</svg>b</foreignObject></svg>',
			'<math><mtext>a</math>b</mtext></math>',
		]) {
			const input = '<DIV  CLASS=x><!--remove me-->a  b</DIV>' + content
			for (const options of [{}, { stripComments: true }, { lineWrap: 20 }]) {
				assert.equal(htmlFmt(input, options), input)
				assert.equal(htmlFmt(htmlFmt(input, options), options), input)
			}
		}
	})
	it('formats before an unterminated region and copies its entire tail', () => {
		for (const region of [
			'<pre><svg>unterminated',
			'<svg><foreignObject><textarea>unterminated',
			'<pre><textarea>x',
			'<svg><title>x',
		]) {
			for (const options of [{}, { stripComments: true }, { lineWrap: 20 }]) {
				const output = htmlFmt('<P>A  B</P>' + region, options)
				assert.equal(output, '<p>A B</p>\n' + region)
				assert.equal(htmlFmt(output, options), output)
			}
		}
	})
	it('still formats around well-formed nested regions and hidden end tags', () => {
		const region = '<pre><svg><foreignObject><textarea></svg></textarea></foreignObject></svg></pre>'
		assert.equal(htmlFmt('<DIV>a  b</DIV>' + region + '<P>c  d</P>'), '<div>a b</div>\n' + region + '\n<p>c d</p>')
	})
})

describe('last review: R-8 misnested body and head preserve the entire input', () => {
	for (const input of [
		'<html><head></head><body>a</body>x</html>',
		'<html><head></head>x<body>a</body></html>',
		'<body>a<head></head>b</body>',
		'<body>a</body><p>b</p>',
		'<body>a<body>b</body>',
	]) {
		it(`preserves ${input}`, () => {
			for (const options of [{}, { stripComments: true }, { lineWrap: 20 }]) assert.equal(htmlFmt(input, options), input)
		})
	}
	it('formats the edge-cases fixture with either comment option', () => {
		const input = readFileSync(new URL('../differential/fixtures/edge-cases.html', import.meta.url), 'utf8')
		assert.notEqual(htmlFmt(input), input)
		assert.notEqual(htmlFmt(input, { stripComments: true }), input)
	})
	it('still formats a normal head and body, including metadata', () => {
		assert.equal(htmlFmt('<HTML><HEAD><TITLE>A</TITLE></HEAD><BODY><P>a  b</P></BODY></HTML>'), '<html>\n\n<head>\n  <title>A</title>\n</head>\n\n<body>\n  <p>a b</p>\n</body>\n\n</html>')
	})
})

describe('last review: README script-data qualification', () => {
	it('qualifies the first script end tag for double-escaped script data', () => {
		const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
		assertIncludes(readme, 'In ordinary script data, `</script>` ends the script')
		assertIncludes(readme, 'an inner `</script>` leaves double escaping')
		assertExcludes(readme, 'A script ends at the first `</script>`')
		const script = '<script><!--<script></script>--></script>'
		assert.equal(htmlFmt(script), script)
	})
})


describe('release review: a leading byte order mark', () => {
	for (const document of [
		'<!DOCTYPE html><HTML><HEAD><TITLE>t</TITLE></HEAD><BODY><P>a  b</P></BODY></HTML>',
		'<body><P>a  b</P></body>',
	]) {
		it(`formats after the mark in ${document}`, () => {
			const input = '\ufeff' + document
			for (const options of [{}, { stripComments: true }]) {
				const output = htmlFmt(input, options)
				assert.equal(output, '\ufeff' + htmlFmt(document, options))
				assert.notEqual(output, input)
				assert.equal(htmlFmt(output, options), output)
			}
		})
	}
})
