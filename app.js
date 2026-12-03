import { NOTION_PROXY_URL, DATABASE_ID, MOCK_POSTS } from './public/data/data.js';
// =========================================================================
// 2. 상태 관리
// =========================================================================
const state = {
  posts: [],
  category: 'ALL',
  keyword: ''
};

function mapNotionPageToPost(page) {
  const props = page.properties || {};

  // 'Title' 또는 기본 '이름' 등 title 타입 속성을 자동으로 탐색
  const titleProp = Object.values(props).find((p) => p.type === 'title');
  const title = titleProp?.title?.map((t) => t.plain_text).join('') || '제목 없음';

  const category = props.Category?.select?.name || 'Uncategorized';
  const tags = props.Tags?.multi_select?.map((t) => t.name) || [];
  const summary = props.Summary?.rich_text?.map((t) => t.plain_text).join('') || '';
  const date = props.Date?.date?.start || page.created_time?.slice(0, 10) || '';

  return {
    id: page.id,
    title,
    category,
    tags,
    summary,
    date,
    content: '',
    isNotion: true,
    loaded: false
  };
}



// =========================================================================
// 3. 데이터 로드 (프록시 URL 유무에 따라 Notion API 또는 Mock 데이터 사용)
// =========================================================================
async function loadPosts() {
  if (NOTION_PROXY_URL && DATABASE_ID) {
    try {
      const res = await
      fetch(`${NOTION_PROXY_URL}/v1/databases/${DATABASE_ID}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      if (!res.ok) throw new Error(`Notion 데이터 로드 실패(${res.status})`);

      const data = await res.json();
      console.log('Notion 데이터 로드 성공:', data);
      state.posts = (data.results || []).map(mapNotionPageToPost);
    } catch (err) {
      console.error(err);
      state.posts = MOCK_POSTS;
    }
  } else {
    state.posts = MOCK_POSTS;
  }
  renderCategories();
  renderPosts();
}

// =========================================================================
// 4. UI 렌더링 함수
// =========================================================================
function renderCategories() {
  const categories = ['ALL', ...new Set(state.posts.map((p) => p.category))];
  document.getElementById('categoryTabs').innerHTML = categories.map((cat) => {
    const active = state.category === cat;
    return `
      <li>
        <button type="button" data-category="${cat}"
          class="px-3.5 py-1.5 rounded-full border transition-colors cursor-pointer ${
            active
              ? 'bg-neutral-900 text-white border-neutral-900'
              : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-900'
          }">
          ${cat}
        </button>
      </li>
    `;
  }).join('');
}

function renderPosts() {
  const kw = state.keyword.trim().toLowerCase();
  const filtered = state.posts.filter((post) => {
    const matchCat = state.category === 'ALL' || post.category === state.category;
    const matchKw = !kw ||
      post.title.toLowerCase().includes(kw) ||
      post.summary.toLowerCase().includes(kw) ||
      post.tags.some((t) => t.toLowerCase().includes(kw));
    return matchCat && matchKw;
  });

  const gridEl = document.getElementById('postGrid');
  const emptyEl = document.getElementById('emptyState');

  if (filtered.length === 0) {
    gridEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  gridEl.innerHTML = filtered.map((post) => `
    <article data-post-id="${post.id}"
              class="group p-6 bg-white border border-neutral-200 rounded-xl hover:border-neutral-900 transition-colors cursor-pointer flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between text-xs text-neutral-400 mb-2">
          <span class="font-semibold text-neutral-700">${post.category}</span>
          <time datetime="${post.date}">${post.date}</time>
        </div>
        <h3 class="text-base font-bold text-neutral-900 group-hover:underline underline-offset-4">
          ${post.title}
        </h3>
        <p class="mt-2 text-sm text-neutral-600 line-clamp-2">${post.summary}</p>
      </div>
      <div class="mt-4 flex flex-wrap gap-1.5">
        ${post.tags.map((tag) => `<span class="px-2 py-0.5 text-[11px] bg-neutral-100 text-neutral-600 rounded">#${tag}</span>`).join('')}
      </div>
    </article>
  `).join('');
}

function escapeHtml(str = '') {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function richTextToHtml(richText = []) {
  return richText.map((item) => {
    let text = escapeHtml(item.plain_text || '');
    const ann = item.annotations || {};
    if (ann.code) text = `<code class="px-1.5 py-0.5 bg-neutral-100 text-neutral-800 rounded text-xs font-mono">${text}</code>`;
    if (ann.bold) text = `<strong>${text}</strong>`;
    if (ann.italic) text = `<em>${text}</em>`;
    if (ann.strikethrough) text = `<s>${text}</s>`;
    if (item.href) text = `<a href="${escapeHtml(item.href)}" target="_blank" rel="noopener noreferrer" class="underline text-blue-600">${text}</a>`;
    return text;
  }).join('');
}

function blocksToHtml(blocks = []) {
  if (blocks.length === 0) {
    return '<p class="text-neutral-400">작성된 본문내용이 없습니다.</p>';
  }

  return blocks.map((block) => {
    const { type } = block;
    const value = block[type];

    switch (type) {
      case 'paragraph': {
        const html = richTextToHtml(value.rich_text); 
        return html ? `<p>${html}</p>` : '<div class="h-2"></div>';
      }
      case 'heading_1':
        return `<h3 class="text-lg font-bold text-neutral-900 pt-3">${richTextToHtml(value.rich_text)}</h3>`
        ;
      case 'heading_2':
        return `<h4 class="text-base font-bold text-neutral-900 pt-2">${richTextToHtml(value.rich_text)}</h4>`
        ;
      case 'heading_3':
        return `<h5 class="text-sm font-bold text-neutral-900 pt-1">${richTextToHtml(value.rich_text)}</h5>`
        ;
      case 'bulleted_list_item':
        return `<li class="ml-5 list-disc">${richTextToHtml(value.rich_text)}</li>`;
      case 'numbered_list_item':
        return `<li class="ml-5 list-decimal">${richTextToHtml(value.rich_text)}</li>`;
      case 'code': {
        const codeText = escapeHtml(value.rich_text.map((t) => t.plain_text).join(''));
        return `<pre class="p-4 bg-neutral-900 text-neutral-100 rounded-lg overflow-x-auto text-xs font-mono"><code>${codeText}</code></pre>`;
      }
      case 'quote':
        return `<blockquote class="pl-4 border-l-2 border-neutral-300 text-neutral-600 italic">${richTextToHtml(value.rich_text)}</blockquote>`;
      case 'callout':
        return `<div class="p-4 bg-neutral-50 border border-neutral-200 rounded-lg">${richTextToHtml(value.rich_text)}
        </div>`;
      case 'divider': 
        return '<hr class="border-neutral-200 my-4">'; 
      case 'image': {
        const src = value.type === 'external' ? value.external.url : value.file.url;
        return `<img src="${escapeHtml(src)}" alt="" class="rounded-lg border border-neutral-200 max-w-full">`;
      }
      default:
        return '';
    }
  }).join('');
}


async function openModal(postId) {
  const post = state.posts.find((p) => p.id ===
  postId);
  if (!post) return;

  const modalBodyEl = document.getElementById('modalBody');
  document.getElementById('modalCategory').textContent = post.category; 
  document.getElementById('modalTitle').textContent = post.title;
  document.getElementById('modalDate').textContent = post.date;
  document.getElementById('postModal').classList.remove('hidden');

  // Mock 데이터이거나 이미 본문을 불러온 경우 바로표시
  if (!post.isNotion || post.loaded) {
    modalBodyEl.innerHTML = post.content;
    return;
  }

  modalBodyEl.innerHTML = '<p class="text-neutral-400">본문을 불러오는 중...</p>';

  try {
    const res = await
    fetch(`${NOTION_PROXY_URL}/v1/blocks/${post.id}/ch
    ildren?page_size=100`);
    if (!res.ok) throw new Error(`본문 로드 실패
    (${res.status})`);

    const data = await res.json();
    post.content = blocksToHtml(data.results);
    post.loaded = true;
    modalBodyEl.innerHTML = post.content;
  } catch (err) {
    console.error(err);
    modalBodyEl.innerHTML = '<p class="text-red-500">본문을 불러오지 못했습니다.</p>';
  }
}

// =========================================================================
// 5. 이벤트 바인딩
// =========================================================================
document.getElementById('categoryTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-category]');
  if (!btn) return;
  state.category = btn.dataset.category;
  renderCategories();
  renderPosts();
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  state.keyword = e.target.value;
  renderPosts();
});

document.getElementById('postGrid').addEventListener('click', (e) => {
  const card = e.target.closest('article[data-post-id]');
  if (card) openModal(card.dataset.postId);
});

document.getElementById('closeModalBtn').addEventListener('click', () => {
  document.getElementById('postModal').classList.add('hidden');
});

document.getElementById('postModal').addEventListener('click', (e) => {
  if (e.target.id === 'postModal') e.currentTarget.classList.add('hidden');
});

document.addEventListener('DOMContentLoaded', loadPosts);