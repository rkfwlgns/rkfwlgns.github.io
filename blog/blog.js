(function () {
  var view = document.getElementById('blog-view');
  var status = document.getElementById('blog-status');
  var seriesChips = document.getElementById('series-chips');
  var topicChips = document.getElementById('topic-chips');
  var tabSeries = document.getElementById('tab-series');
  var tabTopics = document.getElementById('tab-topics');
  var panelSeries = document.getElementById('panel-series');
  var panelTopics = document.getElementById('panel-topics');
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var catalog = null;
  var mode = 'series';
  var seriesFilter = 'all';
  var topicFilter = 'all';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function formatDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }

  function weekBounds(now) {
    var day = now.getDay();
    var mondayOffset = day === 0 ? -6 : 1 - day;
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset);
    start.setHours(0, 0, 0, 0);
    var end = new Date(start);
    end.setDate(start.getDate() + 7);
    return { start: start, end: end };
  }

  function spotlightPost(posts) {
    var bounds = weekBounds(new Date());
    var inWeek = posts.filter(function (p) {
      var d = new Date(p.date + 'T12:00:00');
      return d >= bounds.start && d < bounds.end;
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    if (inWeek.length) return inWeek[0];
    return posts.slice().sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
  }

  function containsList(post) {
    var ul = el('ul', 'contains');
    ul.appendChild(item('Text', post.readMinutes + ' min read'));
    ul.appendChild(item('Video', post.videoMinutes + ' min'));
    ul.appendChild(item('Interactive', post.module && post.module.name ? post.module.name : 'Module'));
    return ul;
    function item(label, value) {
      var li = el('li');
      li.appendChild(el('strong', null, label + ': '));
      li.appendChild(document.createTextNode(value));
      return li;
    }
  }

  function assetUrl(path) {
    return '../' + String(path || '').replace(/^\//, '');
  }

  function postHref(post) {
    return post.slug + '/index.html';
  }

  function card(post) {
    var article = el('article', 'post-card');
    var a = el('a', 'card-link');
    a.href = postHref(post);
    var img = el('img');
    img.src = assetUrl(post.thumbnail);
    img.alt = '';
    img.width = 1280;
    img.height = 720;
    img.loading = 'lazy';
    a.appendChild(img);
    var copy = el('div', 'post-card-copy');
    if (post.sponsored || post.affiliate) copy.appendChild(el('span', 'badge-sponsored', 'Sponsored'));
    copy.appendChild(el('p', 'posted', formatDate(post.date)));
    copy.appendChild(el('h3', null, post.title));
    copy.appendChild(el('p', null, post.dek));
    copy.appendChild(containsList(post));
    a.appendChild(copy);
    article.appendChild(a);
    return article;
  }

  function spotlightCard(post) {
    var wrap = el('a', 'spotlight');
    wrap.href = postHref(post);
    var img = el('img');
    img.src = assetUrl(post.thumbnail);
    img.alt = '';
    img.width = 1280;
    img.height = 720;
    wrap.appendChild(img);
    var copy = el('div', 'spotlight-copy');
    copy.appendChild(el('p', 'kicker', 'Spotlight this week'));
    if (post.sponsored || post.affiliate) copy.appendChild(el('span', 'badge-sponsored', 'Sponsored'));
    copy.appendChild(el('p', 'posted', formatDate(post.date)));
    var h = el('h2', null, post.title);
    copy.appendChild(h);
    copy.appendChild(el('p', null, post.dek));
    copy.appendChild(containsList(post));
    wrap.appendChild(copy);
    return wrap;
  }

  function visibleCount() {
    if (window.innerWidth <= 720) return 1;
    if (window.innerWidth <= 900) return 2;
    return 3;
  }

  function seriesRow(series, posts) {
    var block = el('section', 'series-block');
    block.setAttribute('aria-labelledby', 'series-' + series.id);
    var head = el('div', 'series-head');
    var titles = el('div');
    var h = el('h2', null, series.title);
    h.id = 'series-' + series.id;
    titles.appendChild(h);
    titles.appendChild(el('p', null, posts.length + (posts.length === 1 ? ' post in this series' : ' posts in this series')));
    head.appendChild(titles);
    var arrows = el('div', 'arrows');
    var back = el('button', 'arrow', '‹');
    back.type = 'button';
    back.setAttribute('aria-label', 'Previous video in ' + series.title);
    var fwd = el('button', 'arrow', '›');
    fwd.type = 'button';
    fwd.setAttribute('aria-label', 'Next video in ' + series.title);
    arrows.appendChild(back);
    arrows.appendChild(fwd);
    head.appendChild(arrows);
    block.appendChild(head);

    var carousel = el('div', 'carousel');
    var track = el('div', 'carousel-track');
    posts.forEach(function (p) { track.appendChild(card(p)); });
    carousel.appendChild(track);
    block.appendChild(carousel);

    var index = 0;
    function maxIndex() {
      return Math.max(0, posts.length - visibleCount());
    }
    function sync() {
      var max = maxIndex();
      if (index > max) index = max;
      var cardEl = track.querySelector('.post-card');
      var gap = 16;
      var step = cardEl ? cardEl.getBoundingClientRect().width + gap : 0;
      track.style.transition = calm ? 'none' : 'transform 0.25s ease';
      track.style.transform = 'translateX(' + (-index * step) + 'px)';
      back.disabled = index <= 0;
      fwd.disabled = index >= max;
      arrows.hidden = posts.length <= visibleCount();
    }
    back.addEventListener('click', function () { index = Math.max(0, index - 1); sync(); });
    fwd.addEventListener('click', function () { index = Math.min(maxIndex(), index + 1); sync(); });
    window.addEventListener('resize', sync);
    requestAnimationFrame(sync);
    return block;
  }

  function chip(label, pressed, onClick) {
    var b = el('button', 'chip', label);
    b.type = 'button';
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    b.addEventListener('click', onClick);
    return b;
  }

  function renderChips() {
    seriesChips.replaceChildren();
    seriesChips.appendChild(chip('Home', seriesFilter === 'home', function () { seriesFilter = 'home'; render(); }));
    seriesChips.appendChild(chip('All series', seriesFilter === 'all', function () { seriesFilter = 'all'; render(); }));
    catalog.series.forEach(function (s) {
      seriesChips.appendChild(chip(s.title, seriesFilter === s.id, function () { seriesFilter = s.id; render(); }));
    });

    topicChips.replaceChildren();
    topicChips.appendChild(chip('All topics', topicFilter === 'all', function () { topicFilter = 'all'; render(); }));
    catalog.topics.forEach(function (t) {
      topicChips.appendChild(chip(t.title, topicFilter === t.id, function () { topicFilter = t.id; render(); }));
    });
  }

  function setMode(next) {
    mode = next;
    var seriesOn = mode === 'series';
    tabSeries.setAttribute('aria-selected', seriesOn ? 'true' : 'false');
    tabTopics.setAttribute('aria-selected', seriesOn ? 'false' : 'true');
    panelSeries.hidden = !seriesOn;
    panelTopics.hidden = seriesOn;
    render();
  }

  function render() {
    if (!catalog) return;
    renderChips();
    view.replaceChildren();
    var posts = catalog.posts.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });

    if (mode === 'topics') {
      var filtered = topicFilter === 'all' ? posts : posts.filter(function (p) {
        return (p.topics || []).indexOf(topicFilter) !== -1;
      });
      if (!filtered.length) {
        status.hidden = false;
        status.textContent = 'No posts in this topic yet.';
        return;
      }
      status.hidden = true;
      var grid = el('div', 'topic-grid');
      filtered.forEach(function (p) { grid.appendChild(card(p)); });
      view.appendChild(grid);
      return;
    }

    status.hidden = true;
    var spot = spotlightPost(posts);
    if (seriesFilter === 'home') {
      if (spot) view.appendChild(spotlightCard(spot));
      return;
    }

    if (seriesFilter === 'all' && spot) view.appendChild(spotlightCard(spot));

    catalog.series.forEach(function (s) {
      if (seriesFilter !== 'all' && seriesFilter !== s.id) return;
      var group = posts.filter(function (p) { return p.series === s.id; });
      if (!group.length) return;
      view.appendChild(seriesRow(s, group));
    });
  }

  tabSeries.addEventListener('click', function () { setMode('series'); });
  tabTopics.addEventListener('click', function () { setMode('topics'); });

  function start(data) {
    catalog = data;
    render();
  }

  if (window.BLOG_CATALOG) {
    start(window.BLOG_CATALOG);
  } else if (window.fetch) {
    fetch('posts.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(start)
      .catch(function () {
        status.hidden = false;
        status.textContent = 'Posts could not be loaded.';
      });
  } else {
    status.hidden = false;
    status.textContent = 'Posts could not be loaded.';
  }
})();
