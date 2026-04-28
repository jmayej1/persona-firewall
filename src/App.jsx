import { useMemo, useState } from 'react'
import './App.css'

const EMPTY_PERSONA = {
  username: '',
  bio: '',
  location: '',
  links: '',
  post: '',
}

const DEMOS = [
  {
    name: 'Journalist and public profile',
    a: {
      username: 'riverdesk.jules',
      bio: 'Local reporter covering transit meetings, library updates, and neighborhood budgets.',
      location: 'Raleigh, NC',
      links: 'julesriverdesk.com, @riverdesk',
      post: 'Filed a recap of the Brier Creek transit session with notes from the library annex.',
    },
    b: {
      username: 'jules.in.public',
      bio: 'Public notes on city walks, book events, and weekend coffee stops.',
      location: 'Raleigh',
      links: '@riverdesk, jules-public.net',
      post: 'Long walk after the Brier Creek session, ending near the library annex.',
    },
  },
  {
    name: 'Organizer and private account',
    a: {
      username: 'civicmira',
      bio: 'Community organizer sharing tenant meeting reminders and mutual aid updates.',
      location: 'Minneapolis, MN',
      links: 'civicmira.org, @civicmira',
      post: 'Printed the green flyer batch for Saturday tabling near the Nicollet co-op.',
    },
    b: {
      username: 'mira.offline',
      bio: 'Private account for garden photos, quiet recipes, and neighborhood snapshots.',
      location: 'Minneapolis',
      links: '@civicmira, mira-notes.net',
      post: 'Saving the green flyer batch scraps after errands by the Nicollet co-op.',
    },
  },
  {
    name: 'Professional and creative identity',
    a: {
      username: 'alex-chen-studio',
      bio: 'Product designer writing about dashboard systems, research notes, and team rituals.',
      location: 'Denver, CO',
      links: 'alexchen.design, @alexchenstudio',
      post: 'Shared a case study about the ember dashboard pattern from last quarter.',
    },
    b: {
      username: 'emberlines',
      bio: 'Ceramic sketches, kiln notes, and small-batch glaze experiments.',
      location: 'Denver',
      links: 'emberlines.shop, @alexchenstudio',
      post: 'Testing a new glaze card inspired by the ember dashboard color study.',
    },
  },
]

const CHECKLIST = [
  'Names, handles, and display names do not reuse the same distinctive words.',
  'Location details are broad enough for the audience and post context.',
  'Links and handles do not connect the personas unintentionally.',
  'The post avoids rare phrases that also appear on the other persona.',
  'Bio and caption details do not combine into an easy identity clue.',
]

const STOP_WORDS = new Set([
  'about',
  'after',
  'again',
  'also',
  'and',
  'are',
  'for',
  'from',
  'into',
  'not',
  'our',
  'the',
  'this',
  'that',
  'with',
  'your',
])

const FIELD_LABELS = {
  username: 'Username',
  bio: 'Bio',
  location: 'Location',
  links: 'Links or handles',
  post: 'Sample post or caption',
}

function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9@._/-]+/g, ' ').trim()
}

function tokenize(value) {
  return normalize(value)
    .split(/\s+/)
    .filter((token) => token.length > 3 && !STOP_WORDS.has(token))
}

function extractHandles(value) {
  return [...value.matchAll(/@[\w.-]+/g)].map(([handle]) => handle.toLowerCase())
}

function extractDomains(value) {
  return [...value.matchAll(/\b(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+\.[a-z]{2,})(?:\/\S*)?/gi)]
    .map((match) => match[1].toLowerCase())
}

function getPhrases(value) {
  const words = tokenize(value)
  const phrases = []

  for (let size = 2; size <= 4; size += 1) {
    for (let index = 0; index <= words.length - size; index += 1) {
      phrases.push(words.slice(index, index + size).join(' '))
    }
  }

  return phrases
}

function uniqueShared(left, right) {
  const rightSet = new Set(right)
  return [...new Set(left.filter((item) => rightSet.has(item)))]
}

function fieldText(persona, fields) {
  return fields.map((field) => persona[field]).join(' ')
}

function makeFinding(severity, title, clue, why, suggestion) {
  return { severity, title, clue, why, suggestion }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function scanPersonas(a, b) {
  const findings = []
  const sharedHandles = uniqueShared(extractHandles(a.links), extractHandles(b.links))
  const sharedDomains = uniqueShared(extractDomains(a.links), extractDomains(b.links))
  const usernameTokens = uniqueShared(tokenize(a.username), tokenize(b.username))
  const locationA = normalize(a.location)
  const locationB = normalize(b.location)
  const sharedLocation =
    locationA && locationB && (locationA.includes(locationB) || locationB.includes(locationA))
  const sharedBioPostPhrases = uniqueShared(
    getPhrases(fieldText(a, ['bio', 'post'])),
    getPhrases(fieldText(b, ['bio', 'post'])),
  ).slice(0, 5)
  const sharedPostWords = uniqueShared(tokenize(a.post), tokenize(b.post)).slice(0, 8)
  const sharedAllTerms = uniqueShared(
    tokenize(fieldText(a, ['username', 'bio', 'location', 'links', 'post'])),
    tokenize(fieldText(b, ['username', 'bio', 'location', 'links', 'post'])),
  ).slice(0, 10)

  if (sharedHandles.length > 0) {
    findings.push(
      makeFinding(
        'High',
        'Same handle appears in links',
        sharedHandles.join(', '),
        'A repeated handle is a direct visible bridge between the two personas.',
        'Remove the repeated handle or replace it with a persona-specific destination.',
      ),
    )
  }

  if (sharedDomains.length > 0) {
    findings.push(
      makeFinding(
        'High',
        'Same domain appears in links',
        sharedDomains.join(', '),
        'A shared website can make the personas look intentionally connected.',
        'Use a separate landing page, omit the link, or mention a broader project category.',
      ),
    )
  }

  if (usernameTokens.length > 0) {
    findings.push(
      makeFinding(
        'Medium',
        'Username wording overlaps',
        usernameTokens.join(', '),
        'Distinctive words reused in usernames can become a memorable cross-persona clue.',
        'Change one username so it does not reuse the same distinctive word.',
      ),
    )
  }

  if (sharedLocation) {
    findings.push(
      makeFinding(
        'Medium',
        'Locations line up',
        `${a.location} / ${b.location}`,
        'The location fields point to the same place or a very close visible match.',
        'Broaden one location, omit it, or use a region that fits the posting context.',
      ),
    )
  }

  if (sharedBioPostPhrases.length > 0) {
    findings.push(
      makeFinding(
        'Medium',
        'Distinctive phrase overlap',
        sharedBioPostPhrases.join(', '),
        'Repeated short phrases across bios or posts can be easy to search or remember.',
        'Rewrite one version with different wording, fewer specifics, or a more general phrase.',
      ),
    )
  }

  if (sharedPostWords.length >= 3) {
    findings.push(
      makeFinding(
        'Low',
        'Caption vocabulary overlaps',
        sharedPostWords.join(', '),
        'Several notable words appear in both sample posts.',
        'Vary the caption language and remove details that are not needed before posting.',
      ),
    )
  }

  if (findings.length === 0 && sharedAllTerms.length > 0) {
    findings.push(
      makeFinding(
        'Low',
        'Light visible overlap',
        sharedAllTerms.slice(0, 5).join(', '),
        'The scanner found small repeated terms, but no direct bridge.',
        'Review whether these terms are common enough for your audience and context.',
      ),
    )
  }

  return findings
}

function createRewrite(post, findings) {
  if (!post.trim()) {
    return 'Add a sample post or caption to generate a safer rewrite.'
  }

  let rewrite = post

  findings.forEach((finding) => {
    const clueParts = finding.clue
      .split(/,|\//)
      .map((clue) => clue.trim())
      .filter((clue) => clue.length > 2)

    clueParts.forEach((clue) => {
      let replacement = 'a recent project'

      if (finding.title.includes('handle')) {
        replacement = 'a separate account'
      } else if (finding.title.includes('domain')) {
        replacement = 'a separate link'
      } else if (finding.title.includes('Username')) {
        replacement = 'a different name'
      } else if (finding.title.includes('Locations')) {
        replacement = 'a broader area'
      } else if (/session|meeting|tabling|event|critique/i.test(clue)) {
        replacement = 'a local event'
      } else if (/library|annex|co-op|studio|office|shop|cafe/i.test(clue)) {
        replacement = 'a community space'
      } else if (/after|weekend|saturday|night|last quarter/i.test(clue)) {
        replacement = 'after work'
      } else if (/flyer|dashboard|zine|poster|glaze|palette|case study|project/i.test(clue)) {
        replacement = 'a recent project'
      }

      rewrite = rewrite.replace(new RegExp(escapeRegExp(clue), 'gi'), replacement)
    })
  })

  if (rewrite === post) {
    rewrite = post
      .replace(/\b(?:at|near|from|in)\s+[A-Z][A-Za-z.-]*(?:\s+[A-Z][A-Za-z.-]*)?/g, 'in a broader area')
      .replace(/\b(?:after errands|on Saturday|last quarter|late night)\b/gi, 'after work')
      .replace(/@\w[\w.-]*/g, 'a separate account')
  }

  rewrite = rewrite
    .replace(/\b(the|this|that)\s+(a|an)\s+/gi, '$2 ')
    .replace(/\b(at|near|by|from|in)\s+the\s+(a|an)\s+/gi, '$1 $2 ')
    .replace(/\s{2,}/g, ' ')
    .trim()

  return `${rewrite}\n\nBefore posting: remove direct links, broaden location clues, and vary any wording that appears on the other persona.`
}

function PersonaFields({ label, persona, onChange }) {
  function update(field, value) {
    onChange({ ...persona, [field]: value })
  }

  return (
    <section className="panel persona-panel" aria-labelledby={`${label}-title`}>
      <div className="panel-heading">
        <p className="eyebrow">{label}</p>
        <h2 id={`${label}-title`}>Persona details</h2>
      </div>

      {Object.entries(FIELD_LABELS).map(([field, fieldLabel]) => (
        <label className="field" key={field}>
          <span>{fieldLabel}</span>
          {field === 'bio' || field === 'post' ? (
            <textarea
              value={persona[field]}
              onChange={(event) => update(field, event.target.value)}
              rows={field === 'post' ? 4 : 3}
            />
          ) : (
            <input
              value={persona[field]}
              onChange={(event) => update(field, event.target.value)}
              type="text"
            />
          )}
        </label>
      ))}
    </section>
  )
}

function App() {
  const [personaA, setPersonaA] = useState(DEMOS[0].a)
  const [personaB, setPersonaB] = useState(DEMOS[0].b)
  const [rewriteSource, setRewriteSource] = useState('b')
  const [copied, setCopied] = useState('')
  const findings = useMemo(() => scanPersonas(personaA, personaB), [personaA, personaB])
  const score = findings.reduce((total, finding) => {
    if (finding.severity === 'High') return total + 35
    if (finding.severity === 'Medium') return total + 22
    return total + 10
  }, 0)
  const cappedScore = Math.min(score, 100)
  const rewrite = createRewrite(rewriteSource === 'a' ? personaA.post : personaB.post, findings)

  async function copyText(label, value) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      window.setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied('Copy unavailable')
    }
  }

  function loadDemo(index) {
    setPersonaA(DEMOS[index].a)
    setPersonaB(DEMOS[index].b)
  }

  function clearForm() {
    setPersonaA(EMPTY_PERSONA)
    setPersonaB(EMPTY_PERSONA)
  }

  return (
    <main className="app-shell">
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">Persona Firewall</p>
          <h1>Flag visible exposure risks before you post.</h1>
          <p className="hero-text">
            Compare two personas locally, spot visible overlap clues, and draft a calmer caption
            before publishing.
          </p>
          <div className="hero-actions">
            <a className="button primary" href="#scanner">Go to scanner</a>
            <button type="button" className="button secondary" onClick={() => loadDemo(0)}>
              Load demo
            </button>
          </div>
        </div>
        <aside className="signal-board" aria-label="Scan preview">
          <div className="scan-line strong"></div>
          <div className="scan-line medium"></div>
          <div className="scan-line soft"></div>
          <p>Visible clue map</p>
          <strong>{findings.length} active flags</strong>
        </aside>
      </section>

      <section className="disclaimer" aria-label="Product disclaimer">
        Persona Firewall flags visible exposure risks. It does not guarantee anonymity, security, or
        protection from doxxing. For high-risk situations, use additional safety practices and expert
        guidance.
      </section>

      <section className="demo-strip" aria-label="Demo profiles">
        <div>
          <p className="eyebrow">Built-in demos</p>
          <h2>Try a realistic comparison</h2>
        </div>
        <div className="demo-actions">
          {DEMOS.map((demo, index) => (
            <button type="button" className="button secondary" key={demo.name} onClick={() => loadDemo(index)}>
              {demo.name}
            </button>
          ))}
          <button type="button" className="button ghost" onClick={clearForm}>
            Clear
          </button>
        </div>
      </section>

      <section className="form-grid" id="scanner">
        <PersonaFields label="Persona A" persona={personaA} onChange={setPersonaA} />
        <PersonaFields label="Persona B" persona={personaB} onChange={setPersonaB} />
      </section>

      <section className="dashboard-grid">
        <section className="panel results-panel">
          <div className="panel-heading row-heading">
            <div>
              <p className="eyebrow">Results dashboard</p>
              <h2>Visible exposure scan</h2>
            </div>
            <button
              type="button"
              className="copy-button"
              onClick={() => copyText('results', findings.map((item) => `${item.severity}: ${item.title} - ${item.suggestion}`).join('\n'))}
            >
              Copy results
            </button>
          </div>
          <div className="score-card">
            <span>Exposure signal</span>
            <strong>{cappedScore}</strong>
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${cappedScore}%` }}></span>
            </div>
          </div>
          <div className="findings">
            {findings.length > 0 ? (
              findings.map((finding) => (
                <article className="finding" key={`${finding.title}-${finding.clue}`}>
                  <span className={`severity ${finding.severity.toLowerCase()}`}>{finding.severity}</span>
                  <h3>{finding.title}</h3>
                  <p className="clue">{finding.clue}</p>
                  <p>{finding.why}</p>
                  <strong>{finding.suggestion}</strong>
                </article>
              ))
            ) : (
              <article className="finding empty">
                <h3>No obvious visible bridges found</h3>
                <p>Review the checklist before posting, especially if the context is sensitive.</p>
              </article>
            )}
          </div>
        </section>

        <section className="panel rewrite-panel">
          <div className="panel-heading">
            <p className="eyebrow">Safer rewrite tool</p>
            <h2>Draft a lower-overlap caption</h2>
          </div>
          <div className="toggle-group" aria-label="Choose rewrite source">
            <button
              type="button"
              className={rewriteSource === 'a' ? 'active' : ''}
              onClick={() => setRewriteSource('a')}
            >
              Persona A
            </button>
            <button
              type="button"
              className={rewriteSource === 'b' ? 'active' : ''}
              onClick={() => setRewriteSource('b')}
            >
              Persona B
            </button>
          </div>
          <pre className="rewrite-output">{rewrite}</pre>
          <button type="button" className="copy-button wide" onClick={() => copyText('rewrite', rewrite)}>
            Copy rewrite
          </button>
        </section>
      </section>

      <section className="panel checklist-panel">
        <div className="panel-heading row-heading">
          <div>
            <p className="eyebrow">Before-you-post checklist</p>
            <h2>Final visible clue pass</h2>
          </div>
          <button
            type="button"
            className="copy-button"
            onClick={() => copyText('checklist', CHECKLIST.join('\n'))}
          >
            Copy checklist
          </button>
        </div>
        <div className="checklist">
          {CHECKLIST.map((item) => (
            <label key={item} className="check-item">
              <input type="checkbox" />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </section>

      <p className="copy-status" role="status" aria-live="polite">
        {copied ? `${copied} copied` : ''}
      </p>
    </main>
  )
}

export default App
