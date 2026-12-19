#!/usr/bin/env python3
"""Sentimental Radio website – built from the saved copy of the old AIIR site (snap.json, sched.json).

python3 build.py   ->  site/
No AIIR: pages are plain HTML, the song feed comes from our own /api/nowplaying (Netlify function
reading the Revma stream), pictures are kept in /media/.
"""
import json, re, os, shutil, html, datetime
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, 'site')
O = 'https://www.sentimentalradio.co.uk'  # snapshot addresses
CANON = 'https://sentimentalradio.co.uk'  # live address (www redirects here)
SNAP = json.load(open(os.path.join(ROOT, 'snap.json')))['pages']
SCHED = json.load(open(os.path.join(ROOT, 'sched.json')))['out']
STREAM = 'https://stream.rcs.revma.com/7pm70tfq8vuvv'
GA = 'G-VYZ3P08VKL'
# DAX listener consent: Google's certified consent tool (AdSense > Privacy & messaging) – AdSense account that holds this site
CMP_PUB = 'pub-7959773050524622'
EMAIL = 'hello@sentimentalradio.co.uk'
esc = html.escape


def soup(path):
    p = SNAP.get(O + path) or {}
    return BeautifulSoup(p.get('html') or '', 'lxml')


def local_img(u):
    m = re.match(r'https?://mmo\.aiircdn\.com/656/([\w\-]+\.(?:jpe?g|png|gif|webp))', u or '')
    return '/media/' + m.group(1) if m else u


def local_link(u):
    return re.sub(r'^https?://(www\.)?sentimentalradio\.co\.uk', '', u or '') or '/'


# ---------------------------------------------------------------- layout
from artists import ARTISTS, ORDER
FB = 'https://www.facebook.com/sentimentalradio'
IG = 'https://www.instagram.com/sentimentalradio'

NAV = [('/', 'Home'), ('/about-us/', 'About us'), ('/progs/', 'Programmes'), ('/artists/', 'Artists'), ('/catch-up/', 'Catch-up'),
       ('/played/', 'What was that song?'), ('/contact/', 'Contact')]


def page(path, title, body, desc='', wide=False, extra_head=''):
    desc = desc or 'Sentimental Radio – nostalgia and easy listening, 24 hours a day, from Sinatra and Ella to Matt Monro and Vera Lynn.'
    nav = ''.join(f'<li><a href="{h}"{" aria-current=\"page\"" if h == path else ""}>{esc(t)}</a></li>' for h, t in NAV)
    nav += '<li class="nav-xmas" data-xmas-season><a href="/sentimental-christmas/" data-xmas data-snow><span aria-hidden="true">❄</span> Sentimental Christmas</a></li>'
    full_title = title if 'Sentimental Radio' in title else f'{title} – Sentimental Radio'
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(full_title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{CANON}{path}">
<meta property="og:title" content="{esc(full_title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{CANON}{path}">
<meta property="og:image" content="{CANON}/brand/icon-1024.png">
<meta property="og:site_name" content="Sentimental Radio">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#C05C42">
<link rel="icon" href="/brand/icon-192.png">
<link rel="apple-touch-icon" href="/brand/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Pacifico&family=Lora:wght@600;700&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/sr.css?v={VER}">
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@type": "RadioStation", "name": "Sentimental Radio", "alternateName": "Sentimental Radio UK", "url": CANON + "/", "logo": CANON + "/brand/icon-1024.png", "slogan": "Every track takes you back", "description": "Nostalgia and easy listening, 24 hours a day.", "areaServed": "GB", "email": EMAIL, "sameAs": ["https://www.facebook.com/sentimentalradio", "https://www.instagram.com/sentimentalradio"]})}</script>
{extra_head}
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
<div class="stripes" aria-hidden="true"></div>
<header class="top">
  <div class="wrap top__in">
    <a class="logo" href="/"><img src="/brand/logo.png" alt="Sentimental Radio" width="368" height="162"></a>
    <div class="np" id="np" hidden>
      <img id="np-art" alt="" src="/brand/icon-192.png" width="64" height="64">
      <div><span class="np__lab">On air now</span><b id="np-title"></b><span id="np-artist"></span></div>
    </div>
    <button class="listen" id="listen" type="button" aria-pressed="false"><span class="listen__ic" aria-hidden="true"></span><span class="listen__t">Listen live</span></button>
  </div>
  <nav class="nav" aria-label="Main">
    <div class="wrap"><button class="nav__btn" type="button" aria-expanded="false" aria-controls="navlist">Menu</button>
    <ul id="navlist">{nav}</ul></div>
  </nav>
</header>
<main id="main" class="wrap{' wrap--wide' if wide else ''}">
{body}
</main>
<footer class="foot">
  <div class="stripes" aria-hidden="true"></div>
  <div class="wrap foot__in">
    <div><img src="/brand/logo.png" alt="Sentimental Radio" width="220" height="97" loading="lazy"><p>Every track takes you back.</p>
    <p class="foot__alexa">On a smart speaker? Just say “Alexa, play Sentimental Radio”.</p></div>
    <div><h2>Get in touch</h2><p class="fbtns"><a class="fbtn" href="/contact/">✉ Send us a message</a><a class="fbtn" href="mailto:{EMAIL}">Email us</a>
    <a class="fbtn" href="{FB}" rel="noopener" target="_blank">Facebook</a><a class="fbtn" href="{IG}" rel="noopener" target="_blank">Instagram</a></p></div>
    <div><h2>The small print</h2><ul>
      <li><a href="/privacy-policy/">Privacy policy</a></li><li><a href="/terms-and-conditions/">Terms and conditions</a></li>
      <li><a href="/competition-rules/">Competition rules</a></li><li><a href="/public-file/">Public file</a></li>
      <li><a href="#" data-cookie-settings>Cookie settings</a></li></ul></div>
  </div>
  <p class="wrap foot__copy">© Sentimental Radio Limited</p>
</footer>
<audio id="radio" preload="none"></audio>
<script>window.SR={{stream:"{STREAM}",ga:"{GA}"}};</script>
<script src="/assets/dax.js?v={VER}" data-cmp="{CMP_PUB}" defer></script>
<script src="/assets/sr.js?v={VER}" defer></script>
<script>{XMAS_JS}</script>
<script src="/assets/season.js?v={VER}" data-line="Merry Christmas from Sentimental Radio – every track takes you back" data-c1="#8e2f1e" data-c2="#C05C42" data-text="#fff8ec" defer></script>
</body>
</html>
'''


def write(path, text):
    d = os.path.join(SITE, path.strip('/'))
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w').write(text)
    BUILT.append(path)


BUILT = []
VER = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M')

# ---------------------------------------------------------------- shared content
def main_col(path):
    b = soup(path)
    col = b.select_one('main .dv-grid > .dv-grid__item') or b.select_one('main')
    return col


def clean(node):
    for sel in ['.aiir-share', 'script', '.c-ad', '.gm-adpos', 'form', '.tb-recently-played', 'style']:
        for x in node.select(sel):
            x.decompose()
    for img in node.select('img'):
        img['src'] = local_img(img.get('src'))
        img['loading'] = 'lazy'
        img.attrs.pop('style', None)
        if not img.get('alt'):
            img['alt'] = ''
    for a in node.select('a[href]'):
        a['href'] = local_link(a['href'])
    for f in node.select('iframe'):
        src = f.get('src', '').replace('www.youtube.com/embed', 'www.youtube-nocookie.com/embed')
        wrap = soup('/').new_tag('div', attrs={'class': 'video'})
        f.replace_with(wrap)
        f['src'] = src
        f.attrs.pop('style', None)
        f['loading'] = 'lazy'
        f['title'] = 'Video'
        wrap.append(f)
    # the old video wrappers carried inline padding – drop empty styled divs around .video
    for d in node.select('div[style]'):
        if d.select_one('.video'):
            d.unwrap()
    for p in node.select('p'):
        if not p.get_text(strip=True) and not p.select('img, iframe'):
            p.decompose()
    # no schedule on the new site (John, 4 Dec)
    for a in node.select('a[href^="/schedule"]'):
        par = a.parent
        if 'sr-btn' in (a.get('class') or []):
            a.decompose()
        elif par is not None and par.name == 'p' and 'find the times' in par.get_text():
            par.clear()
            frag = BeautifulSoup('<p>Peter Milburn presents Sentimental Journey and Gary Robinson presents All-Time Number Ones. You can listen again on our <a href="/catch-up/">catch-up</a> page.</p>', 'html.parser').p
            for c in list(frag.contents):
                par.append(c)
        else:
            a.unwrap()
    # old 'more programmes' block inside the page text: the new page adds its own grid underneath
    for p in node.select('p, h2, h3'):
        if p.get_text(' ', strip=True).startswith('More programmes and on-air features'):
            nxt = p.find_next_sibling()
            prev = p.find_previous_sibling()
            if prev is not None and prev.name == 'hr':
                prev.decompose()
            if nxt is not None and nxt.name in ('ul', 'div'):
                nxt.decompose()
            p.decompose()
    # lists of old episode links -> one button to the catch-up page
    for ul in node.select('ul'):
        links = ul.select('a[href]')
        if links and all('timbre-player' in a['href'] for a in links):
            prev = ul.find_previous_sibling()
            if prev is not None and 'listen back' in prev.get_text().lower():
                prev.decompose()
            ul.replace_with(BeautifulSoup('<p><a class="btn btn--line" href="/catch-up/">Listen again on our catch-up page</a></p>', 'html.parser'))
    # old AIIR picture lists (artists, programmes) -> card grids
    for ul in node.select('ul'):
        pods = ul.select('li.c-pod')
        if not pods:
            continue
        items = []
        for li in pods:
            a = li.select_one('a.c-pod__link'); t = li.select_one('.c-pod__title'); d = li.select_one('.c-pod__description'); im = li.select_one('img')
            if a and t:
                items.append({'href': local_link(a['href']), 'title': t.get_text(strip=True), 'desc': d.get_text(strip=True) if d else '',
                              'img': local_img(im['src']) if im else '/brand/icon-512.png'})
        is_artists = any(i['href'] in ARTIST_PAGES for i in items)
        new = BeautifulSoup(prog_cards(items, 'cards cards--artists' if is_artists else 'cards'), 'lxml').select_one('ul')
        ul.replace_with(new)
    return node


def programmes():
    """The 'Programmes & On-Air Features' list from the old home page sidebar."""
    out = []
    for li in soup('/').select('.c-page-secondary .tb-sectional li.c-pod'):
        a = li.select_one('a.c-pod__link'); t = li.select_one('.c-pod__title'); d = li.select_one('.c-pod__description'); im = li.select_one('img')
        if a and t:
            out.append({'href': local_link(a['href']), 'title': t.get_text(strip=True), 'desc': d.get_text(strip=True) if d else '',
                        'img': local_img(im['src']) if im else '/brand/icon-512.png'})
    return out


PROGS = programmes()


def prog_cards(items, cls='cards'):
    return f'<ul class="{cls}">' + ''.join(
        f'<li class="card"><a href="{p["href"]}"><img src="{p["img"]}" alt="" loading="lazy"><span class="card__b"><b>{esc(p["title"])}</b><span>{esc(p["desc"])}</span></span></a></li>'
        for p in items) + '</ul>'


# ---------------------------------------------------------------- home
XMAS_STREAM = 'https://stream.rcs.revma.com/9ag0rm8ngwpwv'
# Sentimental Christmas (9–25 Dec 2026): banner on the home page, hidden by the browser after Christmas Day
XMAS_BANNER = '''<section class="xmas" id="xmas" data-xmas-season data-snow aria-label="Sentimental Christmas">
  <svg class="xmas__lights" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 8 Q 50 40 100 10 T 200 10 T 300 10 T 400 10 T 500 10 T 600 10 T 700 10 T 800 10 T 900 10 T 1000 10 T 1100 10 T 1200 8" fill="none" stroke="#1d3a2c" stroke-width="3"/>
  </svg>
  <div class="xmas__bulbs" aria-hidden="true">''' + ''.join(f'<i style="left:{4 + n * 8.1:.1f}%;--c:{c};--d:{(n * 0.37) % 1.6:.2f}s"></i>' for n, c in enumerate(['#E8453C', '#F3D894', '#3FA35B', '#4A90E2', '#E3B04B', '#E8453C', '#F3D894', '#3FA35B', '#4A90E2', '#E3B04B', '#E8453C', '#F3D894'])) + '''</div>
  <svg class="xmas__holly" viewBox="0 0 120 90" aria-hidden="true"><g fill="#2f7a47" stroke="#1d5a32" stroke-width="2">
    <path d="M60 50 C 40 30, 20 40, 8 30 C 14 42, 10 50, 2 56 C 18 56, 30 66, 34 78 C 40 66, 50 60, 60 50Z"/>
    <path d="M60 50 C 80 30, 100 40, 112 30 C 106 42, 110 50, 118 56 C 102 56, 90 66, 86 78 C 80 66, 70 60, 60 50Z"/></g>
    <circle cx="52" cy="48" r="9" fill="#C8102E"/><circle cx="66" cy="44" r="9" fill="#D91E36"/><circle cx="60" cy="58" r="9" fill="#B3243A"/>
    <circle cx="49" cy="45" r="2.5" fill="#fff" opacity=".7"/><circle cx="63" cy="41" r="2.5" fill="#fff" opacity=".7"/></svg>
  <div class="xmas__baubles" aria-hidden="true"><span style="--c:#C8102E;--h:34px"></span><span style="--c:#E3B04B;--h:58px"></span><span style="--c:#2f7a47;--h:22px"></span></div>
  <div class="xmas__txt">
    <span class="xmas__new">★ New – our Christmas station ★</span>
    <h2>Sentimental <span>Christmas</span></h2>
    <p>The classic Christmas songs, 24 hours a day, right up to Christmas Day – Bing, Nat, Ella, Dean, Doris and so many more.</p>
  </div>
  <a class="xmas__btn" href="/sentimental-christmas/" data-xmas>▶&nbsp; Listen to Sentimental Christmas</a>
</section>'''


# Peter Milburn's Christmas Sentimental Journey times (22-25 Dec 2026), hidden by the browser after Christmas Day
SJ_XMAS = '''<section class="sjx" data-xmas-season data-snow aria-label="Peter Milburn's Christmas Sentimental Journey">
  <svg class="sjx__lights" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8 Q 50 34 100 8 T 200 8 T 300 8 T 400 8 T 500 8 T 600 8 T 700 8 T 800 8 T 900 8 T 1000 8 T 1100 8 T 1200 8" fill="none" stroke="#2f7a47" stroke-width="5"/></svg>
  <div class="sjx__bulbs" aria-hidden="true">''' + ''.join(f'<i style="left:{3 + n * 8.0:.1f}%;--c:{c}"></i>' for n, c in enumerate(['#E8453C', '#F3D894', '#3FA35B', '#4A90E2', '#E3B04B', '#E8453C', '#F3D894', '#3FA35B', '#4A90E2', '#E3B04B', '#E8453C', '#F3D894'])) + '''</div>
  <div class="sjx__txt">
    <span class="sjx__new">&#9733; Christmas special &#9733;</span>
    <h2>Peter Milburn&rsquo;s <span>Christmas Sentimental Journey</span></h2>
    <p class="sjx__lead">Playing Christmas favourites by Bing Crosby, Nat King Cole, Ella Fitzgerald, Frank Sinatra, The Carpenters, Matt Monro and more.</p>
    <ul class="sjx__times">
      <li><em class="sjx__ico">&#10052;</em><b>Tuesday<small>22 December</small></b><span><i>12 noon</i><u>to</u><i>2pm</i></span></li>
      <li><em class="sjx__ico">&#9733;</em><b>Christmas Eve</b><span><i>7pm</i><u>to</u><i>9pm</i></span></li>
      <li><em class="sjx__ico">&#127876;</em><b>Christmas Day</b><span><i>10am</i><u>to</u><i>12 noon</i></span><span class="sjx__2"><i>9pm</i><u>to</u><i>11pm</i></span></li>
    </ul>
  </div>
</section>'''

# Shared on every page: Sentimental Christmas pop-up player, snow on [data-snow], hidden after Christmas Day
XMAS_JS = '''(function(){var end=new Date("2026-12-26T00:00:00");if(new Date()>end){document.querySelectorAll("[data-xmas-season]").forEach(function(e){e.remove()});return}
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-xmas]");if(!a)return;var r=document.getElementById("radio");if(r&&!r.paused)r.pause();if(window.Capacitor)return;
var w=window.open("/sentimental-christmas/","sentimentalchristmas","width=500,height=860,resizable=yes,scrollbars=yes");if(w){e.preventDefault();w.focus()}});
if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
document.querySelectorAll("[data-snow]").forEach(function(el){var c=document.createElement("canvas");c.className="snowfx";c.setAttribute("aria-hidden","true");el.appendChild(c);
var x=c.getContext("2d"),f=[],W=0,H=0,big=el.offsetHeight>120,n=big?90:18;function rs(){W=c.width=el.offsetWidth;H=c.height=el.offsetHeight}rs();addEventListener("resize",rs);
for(var i=0;i<n;i++)f.push({x:Math.random()*W,y:Math.random()*H,r:(big?1.2:.8)+Math.random()*(big?2.8:1.6),s:(big?.35:.25)+Math.random()*(big?.9:.5),w:Math.random()*6});
(function t(){x.clearRect(0,0,W,H);x.fillStyle="rgba(255,255,255,.9)";f.forEach(function(p){p.y+=p.s;p.w+=.012;p.x+=Math.sin(p.w)*.35;if(p.y>H+3){p.y=-4;p.x=Math.random()*W}x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()});requestAnimationFrame(t)})()})})();'''


def xmas_page():
    t = open(os.path.join(ROOT, 'xmas_player.html')).read().replace('__STREAM__', XMAS_STREAM).replace('__CANON__', CANON).replace('__CMP_PUB__', CMP_PUB)
    write('/sentimental-christmas/', t)


def home():
    hero = '''<section class="hero">
  <div class="hero__txt">
    <h1>Every track takes you back</h1>
    <p>Nostalgia and easy listening, 24 hours a day – from Sinatra and Ella to Matt Monro and Vera Lynn.</p>
    <p class="btns"><button class="btn btn--big" type="button" data-play>▶ Listen live</button>
    <a class="btn btn--line" href="/catch-up/">Catch up</a> <a class="btn btn--line" href="/artists/">Our artists</a></p>
    <p class="hero__alexa">On a smart speaker? Just say <b>“Alexa, play Sentimental Radio”</b>.</p>
  </div>
  <div class="hero__now" id="hero-now">
    <span class="tag">Playing now</span>
    <img id="hn-art" src="/brand/icon-512.png" alt="" width="300" height="300">
    <b id="hn-title">Sentimental Radio</b><span id="hn-artist">Every track takes you back</span>
    <span class="buy" id="hn-buy"></span>
  </div>
</section>'''
    body = XMAS_BANNER + SJ_XMAS + hero + f'''
<section class="sec"><h2 class="h2">Recently played</h2>
<ul class="songs songs--home" id="recent" data-n="9" data-more="1"><li class="songs__wait">Loading the playlist…</li></ul></section>
<section class="sec"><h2 class="h2">Some of the artists we play</h2>{art_pick(5)}</section>
<section class="sec"><h2 class="h2">Programmes &amp; on-air features</h2>{prog_cards(PROGS)}</section>
'''
    write('/', page('/', 'Sentimental Radio – every track takes you back', body))


# ---------------------------------------------------------------- schedule
SHOW_IMG = {
    'Songs for the Small Hours': '/shows/songs-for-the-small-hours.jpg',
    'Sentimental Breakfast': '/shows/sentimental-breakfast.jpg',
    'The Morning Selection': '/shows/the-morning-selection.jpg',
    'Lunchtime Favourites': '/shows/lunchtime-favourites.jpg',
    'Sentimental Afternoons': '/shows/sentimental-afternoons.jpg',
    'Teatime Treasures': '/shows/teatime-treasures.jpg',
    'Sentimental Evenings': '/shows/sentimental-evenings.jpg',
}
SHOW_LINK = {
    "Peter Milburn's Sentimental Journey": '/sentimental-journey/',
    "Gary Robinson's All-Time Number Ones": '/gary-robinsons-all-time-number-ones/',
    'The Stardust Hour': '/stardust-hour/',
}


def build_schedule():
    days = {}
    for d in SCHED.values():
        wd = d['title'].split(',')[0]
        items = []
        for it in d['items']:
            items.append({'t': it['t'], 'n': it['n'], 'd': it.get('d') or '',
                          'img': SHOW_IMG.get(it['n']) or local_img(it.get('img')),
                          'href': SHOW_LINK.get(it['n'], '')})
        days[wd] = items
    return days


SCHEDULE = build_schedule()
WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']


def schedule_page():
    tabs = ''.join(f'<li><button type="button" role="tab" data-day="{d}" aria-selected="false">{d}</button></li>' for d in WEEK)
    panels = ''
    for d in WEEK:
        rows = ''
        for it in SCHEDULE.get(d, []):
            name = f'<a href="{it["href"]}">{esc(it["n"])}</a>' if it['href'] else esc(it['n'])
            rows += f'<li class="show" data-t="{it["t"]}"><span class="show__t">{it["t"]}</span><img src="{it["img"]}" alt="" loading="lazy"><span><b>{name}</b><span>{esc(it["d"])}</span></span></li>'
        panels += f'<div class="sched__day" role="tabpanel" data-day="{d}" hidden><h2 class="h2">{d}</h2><ul class="shows">{rows}</ul></div>'
    body = f'''<h1 class="h1">Schedule</h1><p class="lead">What's on Sentimental Radio this week. All times are UK time.</p>
<div class="sched"><ul class="tabs" role="tablist">{tabs}</ul>{panels}</div>'''
    write('/schedule/', page('/schedule/', 'Schedule', body, 'What’s on Sentimental Radio this week – programmes and times.'))


# ---------------------------------------------------------------- catch-up
CATCHUP_INTRO = {
    'The Stardust Hour': ('Every night at 10pm, relaxing music to round off your day.', '/media/6217891e412ac.jpg', 'navy', 'stardust'),
    "Peter Milburn's Sentimental Journey": ('A weekly two-hour selection of sentimental favourites.', '/media/621f90411f712.jpg', 'terra', 'journey'),
    "Gary Robinson's All-Time Number Ones": ('A weekly two-hour collection of UK chart toppers.', '/media/692d9fa37df88.jpg', 'green', 'gary'),
}


def catchup_page():
    col = main_col('/catch-up/')
    # walk the old page: each show's name sits in a heading/paragraph, followed by its links
    shows, cur = [], None
    for el in col.select('.s-page *'):
        if el.name in ('h2', 'h3', 'h4', 'strong', 'p', 'b'):
            txt = el.get_text(' ', strip=True)
            for name in CATCHUP_INTRO:
                if txt.startswith(name) and (cur is None or cur['name'] != name):
                    cur = {'name': name, 'items': []}; shows.append(cur)
        if el.name == 'a' and 'timbre-player' in (el.get('href') or '') and cur is not None:
            label = re.sub(r'\.\s', ' ', el.get_text(strip=True))
            if el['href'] not in [i['u'] for i in cur['items']]:
                cur['items'].append({'u': el['href'], 'l': label})
    cards = ''
    for s in shows:
        intro, img, col_, key = CATCHUP_INTRO[s['name']]
        if s['items']:
            first, rest = s['items'][0], s['items'][1:]
            btns = f'<button class="btn btn--big" type="button" data-episode="{esc(first["u"])}" data-title="{esc(s["name"])} – {esc(first["l"])}">▶ Play the latest ({esc(first["l"])})</button>'
            btns += '<ul class="eps">' + ''.join(f'<li><button type="button" class="ep" data-episode="{esc(i["u"])}" data-title="{esc(s["name"])} – {esc(i["l"])}">{esc(i["l"])}</button></li>' for i in rest) + '</ul>'
        else:
            btns = '<p>Come back soon for recent shows.</p>'
        cards += f'<section class="cu cu--{col_}" data-feed="{key}" data-name="{esc(s["name"])}"><img src="{img}" alt="" loading="lazy"><div><h2>{esc(s["name"])}</h2><p>{esc(intro)}</p><div class="cu__eps">{btns}</div></div></section>'
    if not any(s['name'] == "Gary Robinson's All-Time Number Ones" for s in shows):
        intro, img, col_, key = CATCHUP_INTRO["Gary Robinson's All-Time Number Ones"]
        cards += f'<section class="cu cu--{col_}" data-feed="{key}" data-name="Gary Robinson&#x27;s All-Time Number Ones"><img src="{img}" alt="" loading="lazy"><div><h2>Gary Robinson\'s All-Time Number Ones</h2><p>{intro}</p><p>Come back soon to hear Gary\'s recent shows.</p></div></section>'
    body = f'''<h1 class="h1">Catch-up</h1><p class="lead lead--one">Missed a programme? Press play to listen again.</p>
{cards}
<dialog class="ep-dlg" id="ep-dlg"><div class="ep-dlg__in"><h2 id="ep-title"></h2><div class="ep-frame"><iframe id="ep-frame" title="Programme player" allow="autoplay"></iframe></div><audio id="ep-audio" controls preload="none"></audio>
<form method="dialog"><button class="btn">Close</button></form></div></dialog>'''
    write('/catch-up/', page('/catch-up/', 'Catch-up – listen again', body, 'Listen again to The Stardust Hour, Peter Milburn’s Sentimental Journey and Gary Robinson’s All-Time Number Ones.'))


# ---------------------------------------------------------------- playlist search
def played_page():
    body = '''<h1 class="h1">What was that song?</h1>
<p class="lead lead--one">Heard a song in the last seven days? Pick the day and the time you heard it.</p>
<form class="findsong" id="findsong">
  <label>Day <select id="fs-day"></select></label>
  <label>Time <select id="fs-hour"></select></label>
  <button class="btn btn--big" type="submit">Show me the songs</button>
</form>
<ul class="songs songs--list" id="fs-out" aria-live="polite"></ul>'''
    write('/played/', page('/played/', 'What was that song? – playlist search', body, 'Find a song you heard on Sentimental Radio in the last seven days.'))


# ---------------------------------------------------------------- contact
def contact_page():
    body = f'''<h1 class="h1">Contact us</h1>
<section class="hero hero--small"><div class="hero__txt"><h2>Get in touch</h2>
<p>Share a memory or tell us what you think. We'd love to hear from you.</p>
<p class="btns"><a class="btn btn--big" href="#form">Send a message</a> <a class="btn btn--line" href="mailto:{EMAIL}">Email us</a> <a class="btn btn--line" href="{FB}" rel="noopener" target="_blank">Facebook</a> <a class="btn btn--line" href="{IG}" rel="noopener" target="_blank">Instagram</a></p></div></section>
<ul class="tiles">
<li><h3>Share a memory</h3><p>A song that takes you back? We'd love to hear the story behind it.</p></li>
<li><h3>Tell us what you think</h3><p>Ideas, favourite artists or anything else – we read every message.</p></li></ul>
<h2 class="h2" id="form">Send us a message</h2>
<form class="form" name="contact" method="POST" action="https://dashboard.johndash.media/api/siteform/sentimental">
<input type="hidden" name="_subject" value="Sentimental Radio website message"><input type="hidden" name="_next" value="https://www.sentimentalradio.co.uk/thank-you/">
<p class="hp"><label>Leave this empty <input name="_honey"></label></p>
<label>Your name <input name="name" required autocomplete="name"></label>
<label>Your email <input name="email" type="email" required autocomplete="email"></label>
<label>What is it about?
<select name="about"><option>A memory</option><option>A comment about the station</option><option>Something else</option></select></label>
<label>Your message <textarea name="message" rows="7" required></textarea></label>
<button class="btn btn--big" type="submit">Send message</button>
<p class="form__note">We use your details only to reply to you. See our <a href="/privacy-policy/">privacy policy</a>.</p>
</form>'''
    write('/contact/', page('/contact/', 'Contact us', body, 'Share a memory or get in touch with Sentimental Radio.'))
    write('/thank-you/', page('/thank-you/', 'Thank you', '<h1 class="h1">Thank you</h1><p class="lead">Your message is on its way to us. We read every one.</p><p><a class="btn" href="/">Back to the home page</a></p>'))


# ---------------------------------------------------------------- player
def player_page():
    body = '''<section class="player">
<img id="pl-art" src="/brand/icon-512.png" alt="" width="360" height="360">
<span class="tag">On air now</span>
<h1 id="pl-title">Sentimental Radio</h1><p id="pl-artist" class="player__artist">Every track takes you back</p>
<button class="playbig" type="button" data-play aria-label="Play Sentimental Radio"><span class="listen__ic" aria-hidden="true"></span></button>
<p class="buy" id="pl-buy"></p>
<p class="lead">Keep this page open while you listen. You can also listen on a smart speaker: just say “Alexa, play Sentimental Radio”.</p>
</section>
<section class="sec"><h2 class="h2">Recently played</h2><ul class="songs" id="recent"></ul></section>'''
    write('/player/', page('/player/', 'Listen live', body, 'Listen live to Sentimental Radio – nostalgia and easy listening, 24 hours a day.'))


# ---------------------------------------------------------------- programmes page
def progs_page():
    body = f'<h1 class="h1">Programmes &amp; on-air features</h1><p class="lead">Our programmes, and the features you hear during them.</p>{prog_cards(PROGS, "cards cards--big")}'
    # artist profiles
    arts = [{'href': f'/{k}/', 'title': ARTISTS[k]['name'], 'desc': '', 'img': ARTISTS[k]['img']} for k in ORDER]
    body += '<p class="lead"><a class="btn btn--line" href="/artists/">Meet the artists we play</a></p>'
    write('/progs/', page('/progs/', 'Programmes', body, 'Programmes and on-air features on Sentimental Radio.'))
    ab = f'''<h1 class="h1">Artists</h1><p class="lead">The stories behind some of the voices you hear on Sentimental Radio. Pick an artist to find out more.</p>
{prog_cards(arts, "cards cards--artists cards--all")}'''
    write('/artists/', page('/artists/', 'Artists we play', ab, 'Artist profiles: the singers and stars you hear on Sentimental Radio, from Frank Sinatra and Ella Fitzgerald to Matt Monro and Vera Lynn.'))
    global ARTS
    ARTS = arts


# ---------------------------------------------------------------- plain content pages
ARTS = []
SPECIAL = {'/sentimental-christmas/', '/', '/catch-up/', '/schedule/', '/artists/', '/played/', '/contact/', '/player/', '/searchresults/', '/hm-the-queen/', '/artist/', '/progs/'}
FEATURE_PAGES = {'/great-american-songbook/', '/easy-listening-at-eurovision/', '/the-beatles-songbook/', '/sing-something-simple/',
                 '/stardust-hour/', '/sentimental-journey/', '/gary-robinsons-all-time-number-ones/'}
SMALL_PRINT = {'/competition-rules/', '/terms-and-conditions/', '/privacy-policy/', '/public-file/', '/about-us/'}
ARTIST_PAGES = sorted(p.replace(O, '') for p, v in SNAP.items()
                      if v.get('status') == 200 and p.replace(O, '') not in SPECIAL | FEATURE_PAGES | SMALL_PRINT)


def about_tidy(inner):
    for a in inner.select('a.sr-btn'):
        a.decompose()
    ul = inner.select_one('ul.cards--artists')
    if ul is not None:
        ul.replace_with(BeautifulSoup(art_pick(9), 'html.parser'))
    # John 4 Dec: drop the three short blocks, the Care Radio and 'who runs' questions, and the share links
    for h in inner.find_all(['h3', 'h4']):
        if h.get_text(strip=True) in ('24 hours a day', 'Presented shows', 'Listen your way'):
            nxt = h.find_next_sibling()
            if nxt is not None and nxt.name == 'p':
                nxt.decompose()
            h.decompose()
    for d in inner.find_all('details'):
        q = d.get_text(' ', strip=True)
        if 'connected to Care Radio' in q or 'Who runs Sentimental Radio' in q or 'request a song' in q.lower():
            d.decompose()
    for h in inner.find_all(['h2', 'h3']):
        if h.get_text(strip=True) == 'Share':
            nxt = h.find_next_sibling()
            if nxt is not None and nxt.name in ('ul', 'div'):
                nxt.decompose()
            h.decompose()


# ---------------------------------------------------------------- legal pages (John, 9 Dec 2026: same check as Care/Cheesy/Comedy on 8 Dec)
LEGAL_DATE = '9th December 2026'
COOKIES_HTML = """<h2>Cookies, analytics and your information</h2>
<p><b>Cookies.</b> We use Google Analytics to count visitors and see which pages are most popular. It only runs if you choose
<b>Accept</b> on our cookie message – if you choose <b>Reject</b>, no analytics cookies are set. We remember your choice on your own
device. You can change it at any time using <a href="#" data-cookie-settings>Cookie settings</a> at the bottom of every page.</p>
<p><b>Messages and forms.</b> When you send us a message using a form on this website, it is emailed to us by our own DASHBOARD system
(dashboard.johndash.media, run by John Dash Media). We only use what you send to reply to you, and we don't sell or share it.</p>
<p><b>Listening and videos.</b> Our live stream and player don't set advertising cookies. Videos on our artist pages use YouTube's
privacy-enhanced mode, so YouTube doesn't set cookies unless you play a video.</p>
<p><b>Your rights.</b> Under UK data protection law (the UK GDPR and the Data Protection Act 2018) you can ask for a copy of the
information we hold about you, ask us to correct or delete it, or object to how we use it. Email us at
<a href="mailto:hello@sentimentalradio.co.uk">hello@sentimentalradio.co.uk</a>. If you're unhappy with how we've handled your information, you can complain to the
Information Commissioner's Office (ICO) at <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener">ico.org.uk</a> or on 0303 123 1113.</p>"""


def legal_fix(path, inner):
    norm = lambda t: re.sub(r'[\s\xa0]+', ' ', t).strip()
    # the company is Sentimental Radio Ltd (13909692); 12266313 is Care Radio CIC's number
    for t in inner.find_all(string=re.compile(r'Sentimental Radio CIC|12266313')):
        new = re.sub(r'Sentimental Radio CIC \((?:with )?company number 12266313\)', 'Sentimental Radio Ltd (company number 13909692)', str(t))
        new = new.replace('Sentimental Radio CIC', 'Sentimental Radio Ltd').replace('12266313', '13909692')
        t.replace_with(new)
    for t in inner.find_all(string=re.compile(r'1st December 2025')):
        t.replace_with(str(t).replace('1st December 2025', LEGAL_DATE))
    if path == '/competition-rules/':
        # John 9 Dec: no magazines or other groups' 'Winsomething' / 'Clicks Win' pages
        for q in inner.find_all('p'):
            t = norm(q.get_text())
            if t.startswith('1.2') and 'magazine' in t and 'Specific Terms' in t:
                q.clear()
                q.append('1.2 Each Competition may also have its own specific terms and conditions explaining how to enter, what the '
                         'opening/closing dates and times are, what the Competition winner\u2019s prize will be etc. These \u201cSpecific Terms\u201d '
                         'will, as applicable, be broadcast on-air and/or published on our website or social media pages promoting the particular Competition.')
        for q in inner.find_all('p'):
            if 'Phone-paid Services Authority' in q.get_text() or 'psauthority' in str(q):
                q.decompose()
        for q in inner.find_all('p'):
            t = norm(q.get_text())
            if t.startswith('4.1 ') and 'Premium rates' in t:
                sib = q.find_next_sibling(); q.decompose()
                while sib is not None and not re.match(r'\d+\.\d', norm(sib.get_text())):
                    nxt = sib.find_next_sibling(); sib.decompose(); sib = nxt
                break
        for q in inner.find_all('p'):
            t = norm(q.get_text())
            if t.startswith('9.7 ') and 'premium' in t.lower():
                q.decompose()
            elif t.startswith('9.8 '):
                f = q.find(string=re.compile(r'9\.8'))
                if f is not None:
                    f.replace_with(str(f).replace('9.8', '9.7', 1))
        n = 0; manip = None
        for q in inner.find_all('p'):
            t = norm(q.get_text())
            if not re.match(r'4\.\d+\b', t):
                continue
            n += 1
            f = q.find(string=re.compile(r'4\.\d+'))
            if f is not None:
                f.replace_with(re.sub(r'4\.\d+', f'4.{n}', str(f), count=1))
            if 'Manipulation' in t:
                manip = f'4.{n}'
        if manip:
            for t in inner.find_all(string=re.compile(r'appears at 4\.\d+')):
                t.replace_with(re.sub(r'appears at 4\.\d+', 'appears at ' + manip, str(t)))
    if path == '/privacy-policy/':
        last = [q for q in inner.find_all('p') if 'last reviewed' in q.get_text()]
        node = BeautifulSoup(COOKIES_HTML, 'html.parser')
        if last:
            last[-1].insert_before(node)
        else:
            inner.append(node)
    if path == '/public-file/':
        # there's no form on this page: point people to the contact page instead
        for q in inner.find_all('p'):
            if q.get_text(strip=True).startswith("If you'd like to contact us, please fill in the form below"):
                q.clear(); q.append(BeautifulSoup('To contact us, use our <a href="/contact/">contact page</a>.', 'html.parser'))
        for t in inner.find_all(string=re.compile(r'or use the form below')):
            t.replace_with(str(t).replace('or use the form below', 'or use our contact page'))
        for t in inner.find_all(string=re.compile(r'Last updated: \d+ \w+ 20\d\d')):
            t.replace_with(re.sub(r'Last updated: \d+ \w+ 20\d\d', 'Last updated: 9 December 2026', str(t)))


def content_pages():
    for url, v in SNAP.items():
        path = url.replace(O, '')
        if v.get('status') != 200 or path in SPECIAL:
            continue
        col = clean(main_col(path))
        h1 = col.select_one('h1')
        title = h1.get_text(strip=True) if h1 else path.strip('/').replace('-', ' ').title()
        inner = col.select_one('.s-page') or col
        old = soup(path)
        md = old.select_one('meta[name=description]')
        desc = md['content'].strip() if md and md.get('content') else re.sub(r'\s+', ' ', inner.get_text(' ', strip=True))[:155]
        if path == '/about-us/':
            about_tidy(inner)
        if path in SMALL_PRINT - {'/about-us/'}:
            legal_fix(path, inner)
        if path in ARTIST_PAGES:
            continue
        if path == '/gary-robinsons-all-time-number-ones/':
            first = inner.select_one('img')
            if first is not None:
                (first.find_parent('p') or first).decompose()
        more = ''
        if path in FEATURE_PAGES:
            others = [p for p in PROGS if p['href'] != path]
            more = f'<aside class="more"><h2 class="h2">More programmes and features</h2>{prog_cards(others)}</aside>'
        elif path in ARTIST_PAGES:
            others = [a for a in ARTS if a['href'] != path]
            more = f'<aside class="more"><h2 class="h2">More artists</h2>{prog_cards(others, "cards cards--artists")}</aside>'
        cls = 'prose prose--legal' if path in SMALL_PRINT - {'/about-us/'} else 'prose'
        body = f'<article class="{cls}"><h1 class="h1">{esc(title)}</h1>{inner.decode_contents()}</article>{more}'
        write(path, page(path, title, body, desc))


def art_pick(n):
    """n artists picked at random on each visit (sr.js), plus a link to the Artists page, all in one block."""
    lis = ''.join(f'<li class="card"><a href="/{k}/"><img src="{ARTISTS[k]["img"]}" alt="" loading="lazy"><span class="card__b"><b>{esc(ARTISTS[k]["name"])}</b></span></a></li>' for k in ORDER)
    return (f'<ul class="cards cards--artists cards--pick cards--pick{n}" data-pick="{n}">{lis}'
            '<li class="card card--more"><a href="/artists/"><span>See all our artists</span><b>→</b></a></li></ul>')


def artist_pages():
    for k in ORDER:
        a = ARTISTS[k]; path = f'/{k}/'
        paras = ''.join(f'<p>{esc(x.strip())}</p>' for x in a['bio'].strip().split('\n') if x.strip())
        credit = f'<figcaption>{esc(a["credit"])}</figcaption>' if a.get('credit') else ''
        yt = a['yt']
        video = (f'<h2 class="h2">Watch a classic performance</h2><p>{esc(a["song"])}.</p>'
                 f'<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/{yt}" title="{esc(a["name"])} on YouTube" loading="lazy" allowfullscreen '
                 f'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>'
                 f'<p><a class="btn btn--line" href="https://www.youtube.com/watch?v={yt}" rel="noopener" target="_blank">Watch on YouTube</a></p>')
        others = [x for x in ARTS if x['href'] != path]
        more = f'<aside class="more"><h2 class="h2">More artists</h2>{prog_cards(others, "cards cards--artists")}</aside>'
        body = (f'<article class="prose artist"><h1 class="h1">{esc(a["name"])}</h1><figure class="artist__pic"><img src="{a["img"]}" alt="{esc(a["name"])}">{credit}</figure>'
                f'{paras}{video}</article>{more}')
        desc = f'{a["name"]} on Sentimental Radio: the story of their life and music, and a classic performance to watch.'
        write(path, page(path, a['name'], body, desc))


# ---------------------------------------------------------------- run
if os.path.isdir(SITE):
    shutil.rmtree(SITE)
shutil.copytree(os.path.join(ROOT, 'static'), SITE)
progs_page(); home(); catchup_page(); played_page(); contact_page(); player_page(); xmas_page(); content_pages(); artist_pages()
write('/app/', page('/app/', 'Listen live', SJ_XMAS + open(os.path.join(SITE, 'player', 'index.html')).read().split('<main id="main" class="wrap">')[1].split('</main>')[0]))

# sitemap + robots
urls = [p for p in BUILT if p not in ('/thank-you/', '/app/')]
open(os.path.join(SITE, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
                                                    ''.join(f'<url><loc>{CANON}{p}</loc></url>\n' for p in urls) + '</urlset>\n')
open(os.path.join(SITE, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {CANON}/sitemap.xml\n')
open(os.path.join(SITE, 'llms.txt'), 'w').write(f'''# Sentimental Radio

> Sentimental Radio is a UK online radio station playing nostalgia and easy listening 24 hours a day – crooners, big bands,
> the Great American Songbook and much-loved favourites from Sinatra and Ella Fitzgerald to Matt Monro and Vera Lynn.
> Based in Manchester. Listen online at {CANON}/player/, in the Sentimental Radio app, or say "Alexa, play Sentimental Radio".

- [Listen live]({CANON}/player/)
- [Catch-up]({CANON}/catch-up/): The Stardust Hour, Peter Milburn's Sentimental Journey, Gary Robinson's All-Time Number Ones
- [Programmes]({CANON}/progs/)
- [Artist profiles]({CANON}/artists/)
- [About us]({CANON}/about-us/)
- [Contact us]({CANON}/contact/)
''')
print('pages:', len(BUILT))
