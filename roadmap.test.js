const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const worker = fs.readFileSync('openentry-extension/background.js', 'utf8');
const repo = 'https://github.com/example/project';

function setup(fetch, key = '') {
  let listener;
  const downloads = [];
  const chrome = {
    runtime: { id: 'oe', onMessage: { addListener(fn) { listener = fn; } } },
    downloads: { download(item) { downloads.push(item); return Promise.resolve(1); } }
  };
  vm.runInNewContext(worker, { chrome, fetch, AbortSignal, GROQ_API_KEY: key });
  return {
    scan: url => new Promise(resolve => listener({type:'ROADMAP', url}, {id:'oe'}, resolve)),
    downloads,
    html: () => decodeURIComponent(downloads[0].url.split(',')[1])
  };
}

function github(url) {
  if (url.endsWith('/project')) {
    return Response.json({default_branch: 'dev', description: '<script>unsafe</script>'});
  }
  assert.match(url, /trees\/dev\?recursive=1$/);
  return Response.json({tree: ['README.md','app.py','test_app.py'].map(path => ({path,type:'blob'}))});
}

test('guide uses the default branch, real paths and escaped text', async () => {
  const app = setup(github);
  assert.equal((await app.scan(repo)).ok, true);
  assert.equal(app.downloads[0].filename, 'openentry-roadmap-project.html');
  assert.match(app.html(), /Trace one behavior[\s\S]*?app\.py/);
  assert.match(app.html(), /Check an existing test[\s\S]*?test_app\.py/);
  assert.match(app.html(), /&lt;script&gt;/);
  assert.doesNotMatch(app.html(), /npm install/);
});

test('bad URLs, API failures and empty trees do not download', async () => {
  const app = setup(() => new Response('', {status:403}));
  assert.match((await app.scan('https://notgithub.com/u/p')).error, /Enter https/);
  assert.match((await app.scan(repo)).error, /403/);
  assert.equal(app.downloads.length, 0);
  const empty = setup(() => Response.json({default_branch:'dev', tree:[]}));
  assert.match((await empty.scan(repo)).error, /No files/);
  assert.equal(empty.downloads.length, 0);
});

test('optional provider must cite a real excerpt and can fail gracefully', async () => {
  let provider = true;
  const app = setup(url => {
    if (url.startsWith('https://raw.')) return new Response('print(42)');
    if (!url.startsWith('https://api.groq.com/')) return github(url);
    if (!provider) return new Response('', {status:429});
    const content = JSON.stringify({roadmap:[], issues:[
      {file:'app.py', title:'Grounded', evidenceLine:'print(42)'},
      {file:'app.py', title:'Invented', evidenceLine:'print(99)'}
    ]});
    return Response.json({choices:[{message:{content}}]});
  }, 'gsk_test');
  assert.equal((await app.scan(repo)).ok, true);
  assert.match(app.html(), /Grounded/);
  assert.doesNotMatch(app.html(), /Invented/);
  provider = false;
  app.downloads.pop();
  assert.equal((await app.scan(repo)).ok, true);
  assert.match(app.html(), /AI unavailable/);
});
