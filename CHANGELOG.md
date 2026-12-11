Versions
========

1.2.0
=========

_Release date: 11.12.2026_

- Redesign: type-led layout in self-hosted Archivo (condensed capitals for
  display), near-black ground with one green accent, a green field for the
  live linter and a paper field for contact; the name fills the first screen
- CyberAlertX brought up to date with the live product: the "Cyber threat
  briefing" edition, how it works (evidence apart from severity, AI drafts
  checked against sources, production-grade releases), a strip of its
  server-drawn story illustrations and a phone screen recording
- New: the two iPhone apps, Penni and Perlyna, with App Store links
- New: a live demo of the flake8-debug and flake8-cls-attr-order rules
  (type Python, see the real error codes); open-source tools now show each
  tool's real output instead of logo art
- New: a shelf of public repositories by kind (security, testing, Python,
  apps and bots); "How I can help" and the about section rewritten
- Robustness: no third-party requests (font self-hosted; particles.js,
  devicon and Font Awesome removed), Content-Security-Policy with a hashed
  inline script, every section readable without JavaScript, reduced-motion
  and Save-Data respected, print stylesheet, new share image

1.1.0
=========

_Release date: 04.07.2026_

- Add CyberAlertX pet project (https://cyberalertx.com)
- UI/UX enhancement pass: semantic landmarks, keyboard focus states, skip link,
  fluid hero typography, terminal-style hero prompt, back-to-top button
- Accessibility: reduced-motion support, 44px+ touch targets, fixed heading
  hierarchy, descriptive alt texts, hover effects gated to pointer devices
- Performance: images converted to WebP (~12x lighter), CSS slimmed from 82KB
  to 24KB (unused icon-font glyphs and duplicated devicon bundle removed),
  deferred scripts, lazy-loaded project images
- Social sharing: Open Graph / Twitter card with generated og.jpg, JSON-LD
  person schema, canonical URL, SVG favicon + apple-touch-icon
- Remove dead Universal Analytics snippet (empty tracking ID, service shut down)
- Fluid desktop scaling: root type grows 16px (phone) to 18px (wide screens),
  content column widened to 1140px, highlights 4-up on desktop, larger avatar,
  tech icons, and card typography — phone layout unchanged
- Calmer particle background on phones: smaller shapes, shorter link lines,
  fewer particles, slower drift (desktop values span half a phone screen and
  read as huge triangles); desktop config unchanged

1.0.0
=========

_Release date: 01.07.2025_

- Use new host domain *vyahello.pro*

0.0.4
=========
_Release date: 07.06.2021_

- Update tools logos
- Move resume.pdf file to root
- Update CV content

0.0.3
=========
_Release date: 12.11.2020_

- Refresh portfolio structure

0.0.2
=========
_Release date: 11.05.2020_

- Move social icons to the top

0.0.1
========
_Release date: 11.05.2020_

- Deploy initial blog version
- Introduce readme documentation
- Introduce blog license
- Include recent changes for a blog
- Describe authors for a blog
