/* 가로 PDF 뷰어 - 서비스 워커 (오프라인 캐싱) */
const CACHE = "pdf-viewer-pwa-v1";

// 캐싱할 앱 셸 (정적 자원만)
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/favicon-32.png"
];

// 설치: 앱 셸 미리 캐싱
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch((err) => console.warn("[SW] 캐싱 실패:", err))
  );
});

// 활성화: 이전 캐시 정리
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// 페치: 캐시 우선 전략 (오프라인에서도 앱 로드)
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // GET 요청만 처리
  if (req.method !== "GET") return;

  // 같은 출처 요청만 캐시 전략 적용
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((resp) => {
          // 성공 응답은 캐시에 복사
          if (resp && resp.status === 200) {
            const copy = resp.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return resp;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});

// 업데이트 알림
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
