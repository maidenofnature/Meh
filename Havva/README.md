# HAVVA — Beyond Form

An identity that cannot be defined by a single form.

A single-page, interactive portfolio for Havva Motevalian, built with Python 3.12+, Flask, Jinja2, Three.js, custom GLSL, GSAP / ScrollTrigger, and Lenis. All artwork is generated in real time. There are no floral elements, downloaded 3D models, or image stand-ins for the main entity.

## Run locally

From this directory, using Python 3.12 or newer:

```sh
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Windows activation:

```powershell
.venv\Scripts\Activate.ps1
```

Open **http://127.0.0.1:5000**. If port 5000 is occupied on macOS, use `PORT=5050 python app.py` and open http://127.0.0.1:5050. Stop the server with Ctrl+C. No Node installation or build step is required to run the website. JavaScript libraries and fonts are stored locally; normal use makes no third-party requests.

The Flask development server binds to localhost with debug disabled. For deployment use a production WSGI server targeting `app:app`, with HTTPS provided by your host. No hosting deployment is configured.

## Edit personal content

Update `data/profile.json`, then refresh the page. Flask reads it on each request. Unknown personal information is intentionally empty. Empty fields display clearly identified placeholders; contact fields without destinations are text, not broken links. The conceptual copy describes the artwork and does not claim professional experience.

Supported fields:

| Field | Shape |
| --- | --- |
| `first_name`, `last_name` | Strings |
| `professional_title`, `biography` | Strings |
| `work_experience` | Objects with `role`, `organization`, `period`, `description` |
| `education` | Objects with `degree`, `institution`, `period` |
| `skills`, `interests` | Lists of strings |
| `career_milestones` | Objects with `title`, `year`, `description` |
| `certifications` | Objects with `name`, `issuer`, `year` |
| `projects` | Objects with `name`, `category`, `description`, `image`, `image_alt`, `url` |
| `linkedin_url`, `email`, `other_contact` | Strings |
| `social_links` | Objects with `label`, `url` |

Project images must be placed in `static/images/` and referenced as `/static/images/your-image.webp`. Images are lazy loaded. An absent image uses an abstract CSS study, visibly distinguished from portfolio imagery. External links require an explicit `https://` or `http://` URL. Text is escaped by Jinja. Keep the JSON object and list types intact. Do not add credentials or private information to the profile.

## One entity, six states

1. **Living Orb:** amethyst transmission shell, iridescent liquid interior, Fresnel atmosphere, and luminous particles.
2. **Liquid Identity:** an asymmetrical chrome surface with layered organic shader displacement.
3. **Glass Ribbons:** a compatible surface morph plus intertwined, translucent parametric ribbons.
4. **Organic Evolution:** recursive abstract branches progressively revealed with geometry draw ranges.
5. **Fragmented Reality:** individual glass triangles separate, rotate, float, and reassemble as scroll progresses.
6. **Living Matter:** the chrome surface morphs into a softer membrane with stronger, slower breathing displacement.

`scene.js` owns one renderer, shared studio lighting, procedural environment reflections, cursor response, camera movement, and scroll state. Adjacent states overlap through controlled crossfades; compatible surfaces use real morph targets. Materials use physical transmission, iridescence, and dispersion. This is real-time approximated glass, not path-traced refraction or volumetric rendering.

## Source layout

```text
app.py                         Flask application factory and profile loading
data/profile.json              Editable personal content
templates/index.html           Semantic single-page Jinja template
static/css/main.css            Art direction, components, motion, fallback
static/css/responsive.css      Desktop, tablet, and mobile compositions
static/js/main.js              Initialization and progressive enhancement
static/js/scene.js             Persistent WebGL scene and performance controls
static/js/animations.js        GSAP and ScrollTrigger choreography
static/js/interactions.js      Navigation, cursor, motion control, dialog
static/js/objects/             Procedural geometry and six-state materials
static/js/shaders/             GLSL surface deformation and particle shaders
static/js/vendor/              Pinned JavaScript libraries
static/fonts/                  Locally hosted editorial typography
tests/test_app.py              Server, content, escaping, and asset checks
scripts/browser_check.py       Optional desktop/mobile WebGL browser checks
```

## Accessibility and performance

Semantic sections, skip navigation, visible keyboard focus, accessible mobile navigation with focus containment and Escape dismissal, native dialog, and functional anchor links are included. `prefers-reduced-motion` disables entrance choreography and smooth scrolling, and freezes ambient motion while preserving scroll-dependent sculpture changes. The motion control also pauses ambient animation. A static CSS artwork and readable portfolio remain available when WebGL fails; core content works with JavaScript disabled.

Mobile and low-core devices use fewer segments and particles, no antialiasing, and a pixel ratio capped at 1. Other screens cap pixel ratio at 1.5; sustained slow frames reduce it further. Rendering pauses in hidden tabs. Paused scenes redraw only when interaction or scrolling requires it. A ResizeObserver recalculates chapter positions after content changes. WebGL context loss shows the fallback until restoration.

## Verify

```sh
python -m unittest discover -s tests -v
```

Optional browser checks, with the Flask server running:

```sh
pip install playwright==1.58.0
python scripts/browser_check.py
```

The browser script defaults to installed Google Chrome on macOS. Elsewhere, run `playwright install chromium`, then set `CHROME_PATH=""` when launching the script. Set `QA_URL` for another port and `QA_OUTPUT` for screenshot/report output. The default output directory is `/private/tmp/havva-qa` on macOS; specify a writable path on other platforms. Checks cover the six WebGL states, runtime errors, missing requests, mobile navigation, overflow, motion preference, project dialog, no-WebGL fallback, and JavaScript-disabled access.

Pinned frontend libraries: Three.js **0.170.0**, GSAP / ScrollTrigger **3.12.5**, Lenis **1.1.18**. Fonts: Manrope Medium and Bodoni Moda Regular, with system fallbacks. See `static/THIRD_PARTY.md` for attribution and licenses.

## Editorial refinement

This revision preserves the supplied profile data and six artistic states. It introduces a violet studio-lighting system, an irregular liquid core instead of a torus knot, smoother orb fades, a more prominent portrait and an editorial interlude. Artistic influences remain visible when projects are added. JavaScript syntax was checked; Flask/browser integration could not be tested in the editing environment because Flask dependencies were unavailable.


## Navigation and transformation refinement

The Swiss navigation uses larger labels and an accessible overlay through tablet sizes. The middle journey chapter has a pale lavender ground with dark type; the fixed navigation adapts to that chapter. Personal profile content is unchanged.

Shape handoffs share a frame-independent controller with a minimum transition budget of about 2.4 seconds. This changes the sculpture timing, not the Lenis scroll speed. Closed chrome and membrane surfaces share a topology; glass ribbons use a separate, non-overlapping surface transition. Materials are warmed before rendering to avoid first-use shader compilation in the middle of a transformation. Large anchor jumps dissolve to their destination. Reduced-motion preferences bypass timed shape transitions.

Optional regression checks (Node 22+):

```sh
node --test tests/transitions.test.mjs
```
