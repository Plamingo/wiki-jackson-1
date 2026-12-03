// =========================================================================
// 1. 설정 및 데이터 소스
//    - 추후 Cloudflare Workers 프록시 주소를 입력하면 Notion 실시간 연동 가능
// =========================================================================
// https://app.notion.com/p/42951d38e2ca80a8b1b4cd852b7a3e53?v=42951d38e2ca802d8e5c000c24f7220e

// export const NOTION_PROXY_URL = ''; // 예: 'https://my-notion-proxy.workers.dev/posts'
export const NOTION_PROXY_URL = "/api";

export const DATABASE_ID = "42951d38e2ca80a8b1b4cd852b7a3e53"; // Notion 데이터베이스 ID

export const MOCK_POSTS = [
  {
    id: '1',
    title: 'JavaScript 이벤트 루프와 마이크로태스크 큐',
    category: 'JavaScript',
    tags: ['비동기', 'Promise', 'EventLoop'],
    summary: 'Call Stack, Microtask Queue, Macrotask Queue의 실행 우선순위를 코드 예제로 정리합니다.',
    date: '2026-12-01',
    content: `
      <p>브라우저의 자바스크립트 엔진은 싱글 스레드이지만, Web APIs와 이벤트 루프를 통해 비동기 작업을 처리합니다.</p>
      <pre class="p-4 bg-neutral-900 text-neutral-100 rounded-lg overflow-x-auto text-xs"><code>console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
// 출력 순서: 1 -> 3 -> 2</code></pre>
      <p><code>Promise.then</code>은 마이크로태스크 큐에 들어가므로 <code>setTimeout</code>보다 먼저 실행됩니다.</p>
    `
  },
  {
    id: '2',
    title: 'Tailwind CSS 반응형 그리드 레이아웃 패턴',
    category: 'HTML/CSS',
    tags: ['Tailwind', 'Grid', '반응형'],
    summary: '별도의 미디어 쿼리 없이 grid-cols 유틸리티만으로 반응형 카드 UI를 설계하는 방법입니다.',
    date: '2026-11-28',
    content: `
      <p>Tailwind는 모바일 우선(Mobile-First) 접근 방식을 사용합니다.</p>
      <p><code>grid-cols-1 md:grid-cols-2 lg:grid-cols-3</code>처럼 브레이크포인트 접두사만 조합하면 CSS 파일 없이도 일관된 레이아웃을 유지할 수 있습니다.</p>
    `
  }
];