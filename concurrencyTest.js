//I have used jsonplaceholder.typicode.com for testing the real urls and mock fetch for testing the mock urls.

const { fetchWithConcurrency } = require('./concurrency.js');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ ${message}`);
    passed++;
  } else {
    console.log(`❌ ${message}`);
    failed++;
  }
}

function createMockFetch({ delay = 10, failUrls = [], nonOkUrls = [] } = {}) {
  let inFlight = 0;
  let maxObserved = 0;

  const mockFetch = async (url) => {
    inFlight += 1;
    maxObserved = Math.max(maxObserved, inFlight);

    await new Promise((resolve) => setTimeout(resolve, delay));
    inFlight -= 1;

    if (failUrls.includes(url)) {
      throw new Error('Network error');
    }

    if (nonOkUrls.includes(url)) {
      return {
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: async () => ({ message: 'not found' }),
      };
    }

    return {
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ id: 1, url }),
    };
  };

  mockFetch.getMaxObserved = () => maxObserved;
  return mockFetch;
}

async function withMockFetch(mockFetch, fn) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFetch;
  try {
    await fn();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function testMockConcurrencyLimit() {
  const urls = ['a', 'b', 'c', 'd', 'e'];
  const mockFetch = createMockFetch({ delay: 20 });

  await withMockFetch(mockFetch, async () => {
    await fetchWithConcurrency(urls, 2);
  });

  assert(mockFetch.getMaxObserved() <= 2, 'Mock: concurrency never exceeds 2');
}

async function testMock404Handling() {
  const urls = ['good-url', 'bad-url'];
  const mockFetch = createMockFetch({ nonOkUrls: ['bad-url'] });
  let results = [];

  await withMockFetch(mockFetch, async () => {
    results = await fetchWithConcurrency(urls, 2);
  });

  assert(results[0].status === 200, 'Mock: success URL returns 200');
  assert(results[1].status === 404, 'Mock: 404 URL returns status 404');
  assert(results[1].data === null, 'Mock: 404 URL has null data');
}

async function testMockNetworkErrorHandling() {
  const urls = ['good-url', 'offline-url'];
  const mockFetch = createMockFetch({ failUrls: ['offline-url'] });
  let results = [];

  await withMockFetch(mockFetch, async () => {
    results = await fetchWithConcurrency(urls, 2);
  });

  assert(results[1].status === null, 'Mock: network error has null status');
  assert(results[1].responseMessage === 'Network error', 'Mock: network error message captured');
}

async function testMockInvalidConcurrency() {
    const mockFetch = createMockFetch();
    await withMockFetch(mockFetch, async () => {
      try { 
      await fetchWithConcurrency(['url1'], 0);
        assert(false, 'Should throw on maxConcurrency=0');
      } catch (e) {
        assert(
          e.message === 'maxConcurrency must be greater than 0 and should be positive integer',
          'Mock: throws on invalid concurrency'
        );
      }
    
    });
}

async function testRealUrls() {
  const urls = [
    'https://jsonplaceholder.typicode.com/todos/1',
    'https://jsonplaceholder.typicode.com/todos/2',
    'https://jsonplaceholder.typicode.com/todos/3',
    'https://jsonplaceholder.typicode.com/abc',
    'https://this-domain-should-not-exist-1234567890.com',
  ];

  const results = await fetchWithConcurrency(urls, 2);
  console.log(results);
  assert(results[0]?.data?.id === 1, 'Real JSON body returned (id on object)');
  assert(results[1]?.data?.id === 2, 'Real JSON body returned (id on object)');
  assert(results[2]?.data?.id === 3, 'Real JSON body returned (id on object)');
 
}

async function testMockFewerUrlsThanWorkers() {
  const urls = ['url1'];
  const mockFetch = createMockFetch();
  let results = [];

  await withMockFetch(mockFetch, async () => {
    results = await fetchWithConcurrency(urls, 10);
  });

  assert(results.length === 1, 'Mock: handles fewer URLs than MAX_CONCURRENCY');
}

async function run() {
  console.log('\n Running tests...\n');
  await testMockConcurrencyLimit();
  await testMock404Handling();
  await testMockInvalidConcurrency();
  await testMockNetworkErrorHandling();
  await testMockFewerUrlsThanWorkers();
  await testRealUrls();
  console.log(`\n ${passed} passed, ${failed} failed`);
}

run();
