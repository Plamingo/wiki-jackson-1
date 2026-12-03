/**
 * Cloudflare Pages Functions 캐치올(Catch-all) 라우트 핸들러
 * - 파일 경로 `functions/api/[[path]].js`에 의해 `/api` 하위의 모든 요청을 수신합니다.
 * - 브라우저의 CORS 제약을 우회하고, Notion API 토큰을 서버 측 환경변수에 숨긴 채
 *   클라이언트 요청을 Notion 공식 API(`https://api.notion.com`)로 중계(Reverse Proxy)합니다.
 *
 * @param {EventContext} context - Cloudflare Pages Functions 실행 컨텍스트
 * @param {Request} context.request - 클라이언트가 보낸 원본 HTTP 요청 객체
 * @param {Object} context.env - Cloudflare 대시보드/환경에 설정된 환경변수 객체 (`NOTION_TOKEN` 포함)
 * @returns {Promise<Response>} CORS 헤더가 추가된 Notion API 응답 객체
 */
export async function onRequest(context) {
  // 요청 객체(request)와 환경변수(env) 추출
  const { request, env } = context;

  // 브라우저의 교차 출처(CORS) 요청을 허용하기 위한 공통 응답 헤더 정의
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*", // 모든 출처 허용 (운영 환경에서는 서비스 도메인으로 제한 권장)
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS", // 허용할 HTTP 메서드 목록
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Notion-Version", // 클라이언트가 보낼 수 있는 요청 헤더 목록
  };

  // 브라우저가 본 요청 전에 보내는 CORS 사전 요청(Preflight, OPTIONS) 처리
  // Notion API로 전달하지 않고 CORS 헤더만 담아 즉시 응답 반환
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // 들어온 요청 URL을 파싱하여 경로(pathname)와 쿼리스트링(search) 분리
  const url = new URL(request.url);
  // 요청 경로에서 앞의 '/api'만 제거하고 나머지 경로를 노션 API로 전달
  // 예: '/api/v1/databases/123/query' -> '/v1/databases/123/query'
  const notionPath = url.pathname.replace(/^\/api/, "");

  // Notion 공식 API 서버로 실제 요청 전달 (쿼리스트링 포함)
  const response = await fetch(`https://api.notion.com${notionPath}${url.search}`, {
    method: request.method, // 클라이언트가 보낸 HTTP 메서드 그대로 전달
    headers: {
      "Authorization": `Bearer ${env.NOTION_TOKEN}`, // 서버 환경변수에 보관된 Notion 시크릿 토큰 주입
      "Notion-Version": "2022-06-28", // Notion API 공식 버전 명시 (필수 헤더)
      "Content-Type": "application/json", // JSON 형식의 요청 본문 명시
    },
    // GET 요청은 본문(body)을 가질 수 없으므로 undefined 처리, 그 외 메서드만 본문 문자열 전달
    body: request.method !== "GET" ? await request.text() : undefined,
  });

  // fetch로 받은 원본 Response의 헤더는 읽기 전용(immutable)이므로,
  // 동일한 본문과 상태 코드/헤더를 가진 새 Response 객체로 복제
  const newResponse = new Response(response.body, response);

  // 복제한 응답에 CORS 헤더를 일괄 추가하여 브라우저가 응답을 정상 수신할 수 있도록 처리
  Object.entries(corsHeaders).forEach(([k, v]) => newResponse.headers.set(k, v));

  // 최종 응답 반환
  return newResponse;
}