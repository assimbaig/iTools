"""Smoke-test a deployed iTools release on Apache or LiteSpeed."""
from datetime import date
import json
from pathlib import Path
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urlsplit

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://itools.live').rstrip('/')
SITE = 'https://itools.live'
ESTIMATORS = ['/tools/rebar-weight.html', '/tools/concrete-volume.html', '/tools/excavation-volume.html']
COLLECTIONS = ['/engineering.html', '/documents.html', '/calculators.html', '/converters.html', '/everyday.html']
PAGES = ['/', '/sitemap.html', '/directory.html', *COLLECTIONS, '/boq.html', '/about.html', '/contact.html', '/terms.html', '/privacy.html'] + ESTIMATORS + ['/tools/isolated-footing.html'] + json.loads(Path(__file__).with_name("foundation-routes.json").read_text()) + json.loads(Path(__file__).with_name("reinforcement-routes.json").read_text()) + json.loads(Path(__file__).with_name("finishes-routes.json").read_text()) + json.loads(Path(__file__).with_name("roads-routes.json").read_text()) + json.loads(Path(__file__).with_name("services-routes.json").read_text()) + json.loads(Path(__file__).with_name("project-routes.json").read_text()) + json.loads(Path(__file__).with_name("finance-routes.json").read_text()) + json.loads(Path(__file__).with_name("document-routes.json").read_text()) + json.loads(Path(__file__).with_name("guide-routes.json").read_text()) + json.loads(Path(__file__).with_name("locale-routes.json").read_text()) + ["/partnerships.html", "/tool-finder.html"]


def get(path, headers=None, payload=None, expected=200):
    body = None if payload is None else json.dumps(payload).encode()
    request = urllib.request.Request(BASE + path, data=body, headers=headers or {})
    try:
        response = urllib.request.urlopen(request, timeout=15)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        assert response.status == expected, (path, response.status, expected)
        return response.headers, response.read().decode()


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.tags = {}
        self.graph = []
        self.read_json = False
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.setdefault(tag, []).append(attrs)
        if tag == 'script':
            self.read_json = attrs.get('type') == 'application/ld+json'

    def handle_endtag(self, tag):
        if tag == 'script':
            self.read_json = False

    def handle_data(self, data):
        if self.read_json:
            self.graph.extend(json.loads(data)['@graph'])


headers, html = get('/')
assert headers.get_content_type() == 'text/html'
assert 'Accept' in ','.join(headers.get_all('Vary', []))
links = ','.join(headers.get_all('Link', []))
assert 'index.md' in links and 'llms.txt' in links
assert 'Explore by task' in html
assert 'id="directory"' not in html and 'id="tool-dialog"' not in html
for path in PAGES:
    _, text = get(path)
    assert "github.com/" not in text.lower(), path
    page = Page(text)
    assert page.tags['title']
    assert any(tag.get('href') == '/sitemap.html' for tag in page.tags['a']), path
    assert any(tag.get('name') == 'description' and tag.get('content') for tag in page.tags['meta'])
    assert {'rel': 'canonical', 'href': SITE + path} in page.tags['link']
home = Page(html)
assert {node['@type'] for node in home.graph} >= {'Organization', 'WebSite', 'WebApplication'}
org = next(node for node in home.graph if node['@type'] == 'Organization')
assert org['contactPoint']['email'] == 'info@isurvix.com'
assert {node.get('href') for node in home.tags['a']} >= {
    '/directory.html', '/boq.html', '/about.html', '/contact.html', '/terms.html', '/privacy.html',
    *COLLECTIONS, 'mailto:info@isurvix.com'}
assert any(form.get('action') == '/directory.html' and form.get('method') == 'get'
           for form in home.tags['form'])
for path in COLLECTIONS:
    _, collection = get(path)
    assert 'Popular tools' in collection and 'Browse categories' in collection, path
    assert '/directory.html?category=' in collection, path
assert 'id="directory"' in get('/directory.html')[1]

map_page = Page(get('/sitemap.html')[1])
map_links = {tag.get('href') for tag in map_page.tags['a']}
assert {*PAGES, '/sitemap.xml'} <= map_links

headers, robots = get('/robots.txt')
assert headers.get_content_type() == 'text/plain'
assert {'User-agent: *', 'Allow: /', 'Content-Signal: search=yes, ai-train=no',
        'Sitemap: ' + SITE + '/sitemap.xml'} <= set(robots.splitlines())
headers, sitemap = get('/sitemap.xml')
assert headers.get_content_type() in ('application/xml', 'text/xml')
entries = ET.fromstring(sitemap).findall('.//{*}url')
assert [entry.findtext('{*}loc') for entry in entries] == [SITE + p for p in PAGES]
for entry in entries:
    stamp = entry.findtext('{*}lastmod')
    assert stamp, entry.findtext('{*}loc')
    modified = date.fromisoformat(stamp)
    assert stamp == modified.isoformat() and modified <= date.today(), stamp
headers, llms = get('/llms.txt')
assert headers.get_content_type() == 'text/plain'
assert all(SITE + path in llms for path in ['/index.md', '/sitemap.html', '/directory.html', '/boq.html', '/contact.html'] + ESTIMATORS + COLLECTIONS)
headers, markdown = get('/index.md')
assert headers.get_content_type() == 'text/markdown'
assert markdown.startswith('# iTools')
assert all(SITE + path in markdown for path in ['/sitemap.html', '/directory.html'] + ESTIMATORS + COLLECTIONS)
for accept, content_type in [
    ('text/markdown', 'text/markdown'),
    ('text/markdown, text/html;q=0.5', 'text/markdown'),
    ('text/html, text/markdown;q=0.5', 'text/html'),
    ('text/html, text/markdown;q=0', 'text/html'),
    ('text/html', 'text/html'),
    ('*/*', 'text/html')
]:
    headers, text = get('/', {'Accept': accept})
    assert headers.get_content_type() == content_type, accept
    assert ('Accept' in ','.join(headers.get_all('Vary', [])) and
            'index.md' in ','.join(headers.get_all('Link', []))), accept
    assert text == (markdown if content_type == 'text/markdown' else html), accept
get('/', {'Accept': 'text/markdown;q=0'}, expected=406)

headers, card_json = get('/.well-known/mcp/server-card.json')
assert headers.get_content_type() == 'application/json'
assert headers['Access-Control-Allow-Origin'] == '*'
card = json.loads(card_json)
schema_path = urlsplit(card['$schema']).path
headers, schema = get(schema_path)
assert headers.get_content_type() == 'application/json'
assert set(json.loads(schema)['required']) <= set(card)
endpoint = urlsplit(card['transport']['endpoint']).path
assert card['transport']['type'] == 'streamable-http' and endpoint == '/mcp.php'
get(endpoint, expected=405)


def rpc(method, params=None, *, origin=None, request_id=1, expected=200):
    request = {'jsonrpc': '2.0', 'method': method}
    if params is not None:
        request['params'] = params
    if request_id is not None:
        request['id'] = request_id
    headers = {'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream'}
    if origin:
        headers['Origin'] = origin
    if method != 'initialize':
        headers['MCP-Protocol-Version'] = card['protocolVersion']
    _, body = get(endpoint, headers, request, expected=expected)
    response = json.loads(body) if body else None
    if response and expected == 200:
        assert response['id'] == request_id
    return response


initialized = rpc('initialize', {'protocolVersion': card['protocolVersion'], 'capabilities': {},
                                 'clientInfo': {'name': 'release-test', 'version': '1.0'}})
assert initialized['result']['protocolVersion'] == card['protocolVersion']
assert initialized['result']['serverInfo'] == card['serverInfo']
assert initialized['result']['capabilities'] == card['capabilities']
assert rpc('notifications/initialized', request_id=None, expected=202) is None
assert rpc('tools/list')['result']['tools'] == card['tools']
answer = rpc('tools/call', {'name': 'calculate_percentage', 'arguments': {'percentage': 15, 'value': 200}})
assert answer['result']['structuredContent'] == {'result': 30}
listing = rpc('tools/call', {'name': 'get_featured_itools'})
assert any(link['url'] == SITE + '/boq.html' for link in listing['result']['structuredContent']['links'])
assert any(link['url'] == SITE + '/directory.html#live-currency-converter'
           for link in listing['result']['structuredContent']['links'])
bad_input = rpc('tools/call', {'name': 'calculate_percentage', 'arguments': {'percentage': '15', 'value': 200}})
assert bad_input['result']['isError']
assert rpc('tools/list', origin='https://example.com', expected=403)['error']
print('Crawl files, metadata, policy links, Markdown negotiation, Link headers, and MCP tools passed.')
