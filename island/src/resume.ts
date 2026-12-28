import { education, jobs, papers, person, projects, skills, teaching, type Entry } from './content';

/** Builds the plain resume page. Runs at build time only, so the page needs no JavaScript. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const link = (href: string, label: string) => `<a href="${esc(href)}">${esc(label)}</a>`;

const entry = (e: Entry) => `
<article>
  <header><h3>${esc(e.org)}${e.now ? ' <span class="tag now">Now</span>' : ''}${e.next ? ' <span class="tag next">Next</span>' : ''}</h3><p class="dates">${e.next ? 'Upcoming' : esc(e.dates)}</p></header>
  <p class="role">${esc(e.role)}${e.place ? `<span>${esc(e.place)}</span>` : ''}</p>
  ${e.intro && (e.now || e.next || e.id === 'cmlab') ? `<p>${esc(e.intro)}</p>` : ''}
  ${e.highlights.length ? `<ul>${e.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
  ${e.links ? `<p class="links">${e.links.map((l) => link(l.href, l.label)).join('')}</p>` : ''}
</article>`;
const section = (id: string, title: string, body: string) => `<section id="${id}"><h2>${title}</h2><div>${body}</div></section>`;

export const resumeHtml = () => `
<nav><a href="../">← Back to the island</a></nav>
<header class="top">
  <h1>${esc(person.name)}</h1>
  <p class="tagline">${esc(person.intro)}</p>
  <p class="links">${link(`mailto:${person.email}`, person.email)}${person.links.map((l) => link(l.href, l.label)).join('')}</p>
</header>
${section('experience', 'Experience', jobs.map(entry).join(''))}
${section('education', 'Education', education.map(entry).join(''))}
${section('papers', 'Papers', papers.map(entry).join(''))}
${section('projects', 'Projects', projects.map(entry).join(''))}
${section('teaching', 'Teaching', teaching.map(entry).join(''))}
${section('skills', 'Skills', `<dl>${skills.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`)}
<footer>No goose was harmed in the making of this resume.</footer>`;
