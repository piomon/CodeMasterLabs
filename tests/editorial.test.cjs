const test = require('node:test')
const assert = require('node:assert/strict')
const {loader} = require('./helpers/load-ts.cjs')
const load = loader({'@/lib/metadata': {serverURL: 'https://codemasterlabs.pl'}})
const {projects} = load('src/lib/defaults')
const {projectSections} = load('src/components/pages/concepts')
const {localMedia} = load('src/components/pages/media')

test('each original concept has a distinct PL and EN walkthrough without changing the source', () => {
  const cases = new Set()
  for (const locale of ['pl', 'en']) {
    for (const project of projects[locale]) {
      const original = structuredClone(project)
      const chapters = projectSections(project, locale)
      assert.equal(chapters.length, 12)
      assert.deepEqual(original, project)
      chapters.forEach(chapter => cases.add(chapter.body))
    }
  }
  assert.equal(cases.size, 72)
})

test('custom project content, empty sections and client work are always retained', () => {
  const original = projects.pl[0]
  const edited = structuredClone(original)
  edited.sections[6].body = 'Treść zmieniona przez autora'
  const examples = [edited, {...original, concept:false}, {...original, title:'Autorski tytuł'}, {...original, sections:[]}, {...original, slug:'other'}]
  for (const entry of examples) assert.equal(projectSections(entry, 'pl'), entry.sections)
})

test('local uploads accept Payload URLs without permitting external or private image routes', () => {
  for (const url of ['/api/media/file/produkt.webp', 'https://codemasterlabs.pl/api/media/file/produkt.webp?version=1']) {
    assert.deepEqual(localMedia({url, alt:'Projekt'}), {url:'/api/media/file/produkt.webp', alt:'Projekt'})
  }
  for (const url of ['//example.org/api/media/file/x.png', '/api/private-files/file/x.png', '/api/media/file/a%2Fb.png', '/api/media/file/%ZZ']) {
    assert.equal(localMedia({url}), null)
  }
})

test('contact and brief use local messages and preserve uncertainty on retries', () => {
  const {formMessage} = load('src/lib/form-message')
  assert.match(formMessage('pl','CHALLENGE_UNAVAILABLE'),/weryfikacji/)
  assert.match(formMessage('en','ATTACHMENT_INVALID'),/file/)
  assert.match(formMessage('en','RATE_LIMIT',true),/original submission/)
  assert.match(formMessage('pl','IDEMPOTENCY_CONFLICT',true),/inną wersję/)
  assert.doesNotMatch(formMessage('pl','internal system error'),/internal/)
})
