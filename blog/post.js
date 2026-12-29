(function () {
  var slug = document.body.getAttribute('data-slug');
  var root = document.getElementById('post-root');
  if (!slug || !root) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function formatDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d.getTime())) return iso;
    var day = d.getDate();
    var ord = (day % 10 === 1 && day !== 11) ? 'st' : (day % 10 === 2 && day !== 12) ? 'nd' : (day % 10 === 3 && day !== 13) ? 'rd' : 'th';
    return d.toLocaleDateString('en-US', { month: 'long' }) + ' ' + day + ord + ', ' + d.getFullYear();
  }

  function appendLinkedText(node, text) {
    var re = /(https?:\/\/[^\s]+)/g;
    var last = 0;
    var match;
    while ((match = re.exec(text))) {
      if (match.index > last) node.appendChild(document.createTextNode(text.slice(last, match.index)));
      var a = document.createElement('a');
      a.href = match[1].replace(/[.,)]+$/, '');
      a.textContent = a.href;
      a.target = '_blank';
      a.rel = 'noopener';
      node.appendChild(a);
      last = match.index + match[1].length;
    }
    if (last < text.length) node.appendChild(document.createTextNode(text.slice(last)));
  }

  function containsList(post) {
    var ul = el('ul', 'contains');
    [['Text', post.readMinutes + ' min read'], ['Video', post.videoMinutes + ' min'], ['Interactive', post.module.name]].forEach(function (pair) {
      var li = el('li');
      li.appendChild(el('strong', null, pair[0] + ': '));
      li.appendChild(document.createTextNode(pair[1]));
      ul.appendChild(li);
    });
    return ul;
  }

  function moduleShell(post) {
    var box = el('section', 'module');
    box.appendChild(el('p', 'module-type', post.module.type));
    box.appendChild(el('h2', null, post.module.name));
    return box;
  }

  function result(text) {
    return el('p', 'result', text);
  }

  var modules = {
    'ready-72': function (box) {
      box.appendChild(el('p', null, 'Check what your household already has. This is a readiness snapshot, not a shopping panic.'));
      var items = [
        'Three days of water, about one gallon per person per day',
        'A few days of food already in the pantry',
        'A little cash for gas, groceries, and essentials',
        'Flashlight, radio, and spare batteries',
        'Important phone numbers written down',
        'Printed directions and a meeting spot everyone knows',
        'A family safe word for unexpected calls'
      ];
      var list = el('ul', 'check-list');
      items.forEach(function (label, i) {
        var li = el('li');
        var id = 'ready-' + i;
        var input = document.createElement('input');
        input.type = 'checkbox';
        input.id = id;
        var lab = document.createElement('label');
        lab.htmlFor = id;
        lab.appendChild(input);
        lab.appendChild(document.createTextNode(label));
        li.appendChild(lab);
        list.appendChild(li);
      });
      box.appendChild(list);
      var btn = el('button', 'go', 'See my readiness');
      btn.type = 'button';
      var out = el('div');
      btn.addEventListener('click', function () {
        var n = list.querySelectorAll('input:checked').length;
        out.replaceChildren(result(n + ' of ' + items.length + ' items are in place. ' + (n === items.length ? 'You can stop here and keep the list somewhere the household can find it.' : 'Fill the gaps one ordinary grocery trip at a time.')));
      });
      box.appendChild(btn);
      box.appendChild(out);
    },
    'breach-checklist': function (box) {
      box.appendChild(el('p', null, 'If your data may be in a leak, work this list in order.'));
      var items = [
        'Freeze credit with the major bureaus, or place a credit ban if you are in Australia',
        'Turn on MFA or a passkey for email and banking',
        'Change reused passwords, starting with email',
        'Watch for calls that already know your details, and hang up',
        'Check recent account logins and new-account alerts'
      ];
      var list = el('ul', 'check-list');
      items.forEach(function (label, i) {
        var li = el('li');
        var id = 'breach-' + i;
        var input = document.createElement('input');
        input.type = 'checkbox';
        input.id = id;
        var lab = document.createElement('label');
        lab.htmlFor = id;
        lab.appendChild(input);
        lab.appendChild(document.createTextNode(label));
        li.appendChild(lab);
        list.appendChild(li);
      });
      box.appendChild(list);
      var btn = el('button', 'go', 'Check progress');
      btn.type = 'button';
      var out = el('div');
      btn.addEventListener('click', function () {
        var n = list.querySelectorAll('input:checked').length;
        out.replaceChildren(result(n === items.length ? 'The first response is done. Keep watching statements for a few weeks.' : n + ' of ' + items.length + ' steps done. Finish the freeze and the email lock next.'));
      });
      box.appendChild(btn);
      box.appendChild(out);
    },
    'scam-sim': function (box) {
      box.appendChild(el('p', null, 'A caller says they are from your bank. They already know your name and the last four digits of a card from a leak. They want the code that just landed on your phone.'));
      var choices = [
        { t: 'Read them the code so they can “stop the fraud.”', ok: false, why: 'A real bank will not ask you to read a one-time code. That code is the takeover.' },
        { t: 'Stay on the line and keep answering questions.', ok: false, why: 'Time on the line is how they collect the next detail. Hang up.' },
        { t: 'Hang up and call the number on the back of your card.', ok: true, why: 'That is the move. You chose the channel, not the caller.' }
      ];
      var wrap = el('div', 'sim-choices');
      var out = el('div');
      choices.forEach(function (c) {
        var b = el('button', 'sim-choice', c.t);
        b.type = 'button';
        b.addEventListener('click', function () {
          out.replaceChildren(result((c.ok ? 'Safe choice. ' : 'That is the trap. ') + c.why));
        });
        wrap.appendChild(b);
      });
      box.appendChild(wrap);
      box.appendChild(out);
    },
    'lock-visual': function (box) {
      box.appendChild(el('p', null, 'Public lock, private key. Anyone can seal a message with the lock. Only the key opens it.'));
      var stage = el('div', 'lock-stage');
      var left = el('div', 'lock-box');
      left.appendChild(el('strong', null, 'Public lock'));
      left.appendChild(el('p', null, 'Shared with the world. Used to seal a message.'));
      var mid = el('div', null, '→');
      var right = el('div', 'lock-box');
      right.appendChild(el('strong', null, 'Private key'));
      right.appendChild(el('p', null, 'Stays with you. Used to open the message.'));
      stage.appendChild(left);
      stage.appendChild(mid);
      stage.appendChild(right);
      box.appendChild(stage);
      var send = el('button', 'go', 'Seal a sample message');
      send.type = 'button';
      var open = el('button', 'go', 'Open with the private key');
      open.type = 'button';
      open.disabled = true;
      var out = el('div');
      send.addEventListener('click', function () {
        left.classList.add('armed');
        right.classList.remove('armed');
        open.disabled = false;
        out.replaceChildren(result('The message is sealed. Anyone can hold the locked box. They still cannot read it.'));
      });
      open.addEventListener('click', function () {
        right.classList.add('armed');
        out.replaceChildren(result('The private key opened it. Guard that key the way you guard the account itself, with MFA and a passkey where you can.'));
      });
      box.appendChild(send);
      box.appendChild(open);
      box.appendChild(out);
    },
    'protect-calc': function (box) {
      box.appendChild(el('p', null, 'Match the lock to what you are protecting.'));
      var form = el('form', 'calc-form');
      form.innerHTML = '<label>What are you protecting?<select name="asset"><option value="low">A low-stakes account</option><option value="mid">Email or shopping</option><option value="high">Banking, payroll, or savings</option></select></label>' +
        '<label>Current lock<select name="lock"><option value="pin">Short PIN or reused password</option><option value="pass">Unique password</option><option value="phrase">Passphrase</option></select></label>' +
        '<label>MFA<select name="mfa"><option value="off">Off</option><option value="sms">Text codes</option><option value="app">Authenticator or passkey</option></select></label>';
      var btn = el('button', null, 'Match protection');
      btn.type = 'submit';
      form.appendChild(btn);
      var out = el('div');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var asset = form.asset.value;
        var lock = form.lock.value;
        var mfa = form.mfa.value;
        var advice = [];
        if (asset === 'high' && lock !== 'phrase') advice.push('Move this one to a passphrase.');
        if (asset !== 'low' && mfa === 'off') advice.push('Turn MFA on.');
        if (asset === 'high' && mfa === 'sms') advice.push('Prefer an authenticator or passkey over text codes.');
        if (lock === 'pin') advice.push('Retire the short PIN or reused password.');
        if (!advice.length) advice.push('This lock matches the bag. Keep recovery methods just as tight.');
        out.replaceChildren(result(advice.join(' ')));
      });
      box.appendChild(form);
      box.appendChild(out);
    },
    'career-flow': function (box) {
      box.appendChild(el('p', null, 'Click a stop to see what that stage taught.'));
      var stops = [
        { t: 'Break/fix', d: 'Stay calm, isolate the fault, and explain it in plain language.' },
        { t: 'IT and devices', d: 'Own the fleet: inventory, patching, and the habits that keep machines boring.' },
        { t: 'Identity and access', d: 'Decide who gets in, from which device, and how you prove it later.' },
        { t: 'Security operations', d: 'Watch, triage, and respond. The earlier stops are still the foundation.' }
      ];
      var row = el('div', 'flow-row');
      var out = el('div');
      stops.forEach(function (s, i) {
        var b = el('button', 'flow-node', (i + 1) + '. ' + s.t);
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          row.querySelectorAll('.flow-node').forEach(function (n) { n.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          out.replaceChildren(result(s.d));
        });
        row.appendChild(b);
      });
      box.appendChild(row);
      box.appendChild(out);
    },
    'zt-visual': function (box) {
      box.appendChild(el('p', null, 'Walk a request through zero trust. Each gate has to pass.'));
      var stops = [
        { t: 'Who is asking?', d: 'Identity first. A familiar network is not proof.' },
        { t: 'Is the device healthy?', d: 'Managed, patched, and known. An unknown laptop does not get a free pass.' },
        { t: 'Is MFA fresh?', d: 'A stolen password should still fail at the second check.' },
        { t: 'Least access', d: 'Open only the thing this person needs, for as long as they need it.' }
      ];
      var row = el('div', 'flow-row');
      var out = el('div');
      var passed = 0;
      stops.forEach(function (s, i) {
        var b = el('button', 'flow-node', s.t);
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          if (i !== passed) {
            out.replaceChildren(result('Start at the first gate and move in order. Zero trust is a sequence, not a vibe.'));
            return;
          }
          b.setAttribute('aria-pressed', 'true');
          passed += 1;
          out.replaceChildren(result(passed === stops.length ? s.d + ' Access granted, narrowly.' : s.d));
        });
        row.appendChild(b);
      });
      box.appendChild(row);
      box.appendChild(out);
    },
    'cmmc-assess': function (box) {
      box.appendChild(el('p', null, 'A short readiness read. This is not an audit score.'));
      var items = [
        'We can name where CUI lives and which systems touch it',
        'Access is granted by role, reviewed, and removed when people leave',
        'MFA is on for remote and privileged access',
        'Devices that touch CUI are inventoried and patched on a clock',
        'Incident response and backup restore have been tested',
        'Policies match what people actually do, and we can show evidence'
      ];
      var list = el('ul', 'check-list');
      items.forEach(function (label, i) {
        var li = el('li');
        var id = 'cmmc-' + i;
        var input = document.createElement('input');
        input.type = 'checkbox';
        input.id = id;
        var lab = document.createElement('label');
        lab.htmlFor = id;
        lab.appendChild(input);
        lab.appendChild(document.createTextNode(label));
        li.appendChild(lab);
        list.appendChild(li);
      });
      box.appendChild(list);
      var btn = el('button', 'go', 'See readiness');
      btn.type = 'button';
      var out = el('div');
      btn.addEventListener('click', function () {
        var n = list.querySelectorAll('input:checked').length;
        var msg = n <= 2 ? 'Start with the CUI boundary and access control.' : n <= 4 ? 'The bones are there. Close the evidence gaps next.' : 'You can likely show your work. Keep the evidence current.';
        out.replaceChildren(result(n + ' of ' + items.length + '. ' + msg));
      });
      box.appendChild(btn);
      box.appendChild(out);
    },
    'patch-calc': function (box) {
      box.appendChild(el('p', null, 'See how quickly an unpatched slice of the fleet becomes the story.'));
      var form = el('form', 'calc-form');
      form.innerHTML = '<label>Devices in the fleet<input name="fleet" type="number" min="1" value="120"></label>' +
        '<label>Devices past the patch window<input name="late" type="number" min="0" value="18"></label>' +
        '<label>Days past due<input name="days" type="number" min="0" value="9"></label>';
      var btn = el('button', null, 'Calculate lag');
      btn.type = 'submit';
      form.appendChild(btn);
      var out = el('div');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var fleet = Math.max(1, Number(form.fleet.value) || 1);
        var late = Math.max(0, Number(form.late.value) || 0);
        var days = Math.max(0, Number(form.days.value) || 0);
        var pct = Math.round((late / fleet) * 100);
        var exposure = late * days;
        out.replaceChildren(result(late + ' devices are late, ' + pct + '% of the fleet. Lag-days: ' + exposure + '. ' + (pct > 10 || days > 14 ? 'That is enough drift to fail a clean compliance story. Close the window.' : 'Keep the window tight and the inventory complete.')));
      });
      box.appendChild(form);
      box.appendChild(out);
    }
  };

  function render(post) {
    document.title = post.title + ' | Content library | Alex Kal';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', post.dek);

    root.replaceChildren();
    var back = el('p', 'back-row');
    var backLink = el('a', null, 'Back to Content library');
    backLink.href = '../index.html';
    back.appendChild(backLink);
    root.appendChild(back);

    if (post.sponsored || post.affiliate) root.appendChild(el('span', 'badge-sponsored', 'Sponsored'));
    root.appendChild(el('h1', null, post.title));
    var author = el('div', 'post-author');
    var photo = el('img', 'post-author-photo');
    photo.src = '../../images/channels4_profile.jpg';
    photo.alt = 'Alex Kal';
    photo.width = 88;
    photo.height = 88;
    author.appendChild(photo);
    var authorCopy = el('div');
    authorCopy.appendChild(el('p', 'blog-byline', 'Alex Kal'));
    authorCopy.appendChild(el('p', 'posted', formatDate(post.date)));
    author.appendChild(authorCopy);
    root.appendChild(author);
    root.appendChild(el('p', 'blog-lead', post.dek));
    root.appendChild(containsList(post));

    var hero = el('figure', 'post-hero');
    var frame = el('div', 'frame');
    var watchUrl = 'https://www.youtube.com/watch?v=' + encodeURIComponent(post.videoId);
    if (location.protocol === 'file:') {
      var poster = document.createElement('a');
      poster.className = 'post-hero-poster';
      poster.href = watchUrl;
      poster.target = '_blank';
      poster.rel = 'noopener';
      poster.setAttribute('aria-label', 'Watch ' + (post.videoTitle || 'this video') + ' on YouTube');
      var posterImg = document.createElement('img');
      var thumb = post.thumbnail || '';
      posterImg.src = thumb.charAt(0) === '/' ? '../..' + thumb : thumb;
      posterImg.alt = '';
      poster.appendChild(posterImg);
      poster.appendChild(el('span', 'post-hero-play', 'Play on YouTube'));
      frame.appendChild(poster);
    } else {
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(post.videoId);
      iframe.title = post.videoTitle;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      frame.appendChild(iframe);
    }
    hero.appendChild(frame);
    var caption = el('figcaption', 'posted');
    caption.appendChild(document.createTextNode((post.videoTitle || 'Video') + (post.videoMinutes ? ' · ' + post.videoMinutes + ' min' : '') + ' · '));
    var watch = el('a', null, 'Watch on YouTube');
    watch.href = watchUrl;
    watch.target = '_blank';
    watch.rel = 'noopener';
    caption.appendChild(watch);
    hero.appendChild(caption);
    root.appendChild(hero);

    var body = el('div', 'post-body');
    (post.body || []).forEach(function (block) {
      if (block.h) body.appendChild(el('h2', null, block.h));
      if (block.p) {
        var p = el('p');
        appendLinkedText(p, block.p);
        body.appendChild(p);
      }
      if (block.ul && block.ul.length) {
        var ul = el('ul', 'post-list');
        block.ul.forEach(function (item) {
          var li = el('li');
          appendLinkedText(li, item);
          ul.appendChild(li);
        });
        body.appendChild(ul);
      }
      if (block.dict && block.dict.length) {
        var dl = el('dl', 'post-dict');
        block.dict.forEach(function (entry) {
          dl.appendChild(el('dt', null, entry.term));
          var dd = el('dd');
          appendLinkedText(dd, entry.def);
          dl.appendChild(dd);
        });
        body.appendChild(dl);
      }
    });
    root.appendChild(body);

    if (post.resources && post.resources.length) {
      var res = el('section', 'resources');
      res.appendChild(el('h2', null, 'Resources mentioned'));
      var ul = el('ul');
      post.resources.forEach(function (r) {
        var li = el('li');
        var a = el('a', null, r.label);
        a.href = r.url;
        a.target = '_blank';
        a.rel = 'noopener';
        li.appendChild(a);
        ul.appendChild(li);
      });
      res.appendChild(ul);
      root.appendChild(res);
    }

    var box = moduleShell(post);
    var build = modules[post.module.id];
    if (build) build(box);
    root.appendChild(box);

    var disc = el('section', 'disclaimer');
    disc.appendChild(el('h2', null, 'Sponsorship and affiliate disclosure'));
    if (post.sponsored || post.affiliate) {
      disc.appendChild(el('p', null, 'This post is sponsored or includes affiliate links. I only partner with products I would stand behind. A commission or paid placement never changes the verdict.'));
    } else {
      disc.appendChild(el('p', null, 'This post is not sponsored and does not include affiliate links.'));
    }
    root.appendChild(disc);
  }

  function start(data) {
    var post = (data.posts || []).filter(function (p) { return p.slug === slug; })[0];
    if (!post) {
      root.replaceChildren(el('p', null, 'This post could not be found.'));
      return;
    }
    render(post);
  }

  if (window.BLOG_CATALOG) {
    start(window.BLOG_CATALOG);
  } else if (window.fetch) {
    fetch('../posts.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(start)
      .catch(function () {
        root.replaceChildren(el('p', null, 'This post could not be loaded.'));
      });
  } else {
    root.replaceChildren(el('p', null, 'This post could not be loaded.'));
  }
})();
