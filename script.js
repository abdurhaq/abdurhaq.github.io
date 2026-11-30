(() => {
  'use strict';
  const root=document.documentElement;
  const themeButton=document.querySelector('.theme');
  function updateTheme() {
    const dark=root.dataset.theme==='dark';
    themeButton.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
    document.querySelector('meta[name="theme-color"]').content=dark?'#191b18':'#f8f7f2';
  }
  themeButton.hidden=false;
  updateTheme();
  themeButton.addEventListener('click',()=>{
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
    try { localStorage.setItem('theme',root.dataset.theme); } catch {}
    updateTheme();
  });
  const clock=document.getElementById('localTime');
  const timeFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function setClock(){const now=new Date();clock.textContent=timeFormat.format(now)+' IST';clock.dateTime=now.toISOString();}
  setClock();setInterval(setClock,15000);
  document.getElementById('year').textContent=new Date().getFullYear();
  document.getElementById('formName').setAttribute('aria-live','polite');

  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const navLinks=[...document.querySelectorAll('.masthead nav a')];
  function updateSection() {
    let section=null;
    for (const link of navLinks) {
      if (document.querySelector(link.hash).getBoundingClientRect().top<=innerHeight*.42) section=link;
    }
    if (window.scrollY+innerHeight>=document.documentElement.scrollHeight-2) section=navLinks.at(-1);
    for (const link of navLinks) {
      if (link===section) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
    }
  }
  let pending=false;
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(()=>{updateSection();pending=false;});}},{passive:true});
  updateSection();
  if ('IntersectionObserver' in window && !motion.matches) {
    const observer=new IntersectionObserver(entries=>{
      for (const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('in-view');observer.unobserve(entry.target);
      }
    },{threshold:.06});
    document.querySelectorAll('.section-head,.poster,.profile-grid,.toolkit').forEach(el=>observer.observe(el));
  }
  function revealNotes(id) {
    const details=document.getElementById(id);
    if (!details || !details.matches('.case-notes')) return;
    details.open=true;
  }
  function revealHash(){revealNotes(location.hash.slice(1));}
  revealHash();addEventListener('hashchange',revealHash);
  document.querySelectorAll('[data-open]').forEach(link=>link.addEventListener('click',()=>{
    revealNotes(link.dataset.open);
    document.getElementById(link.dataset.open).querySelector('summary').focus({preventScroll:true});
  }));

  // The table is the authoritative data source and remains readable without JS.
  const table=document.querySelector('.benchmark');
  const panel=document.createElement('div');
  panel.className='metric-panel';
  const selectLabel=document.createElement('label');
  selectLabel.textContent=table.caption.textContent;
  const select=document.createElement('select');
  select.setAttribute('aria-label','Choose a benchmark metric');
  const rows=[...table.tBodies[0].rows];
  for (const [i,row] of rows.entries()) select.add(new Option(row.cells[0].textContent,String(i)));
  selectLabel.append(select);panel.append(selectLabel);
  const bars=['Vector only','AsOf'].map((name,index)=>{
    const row=document.createElement('div');
    row.className='metric-row';
    const label=document.createElement('span');label.textContent=name;
    const track=document.createElement('div');track.className='metric-track';
    const fill=document.createElement('i');track.append(fill);track.setAttribute('aria-hidden','true');
    const value=document.createElement('strong');
    row.append(label,track,value);panel.append(row);
    return {fill,value,index};
  });
  const explanation=document.createElement('p');explanation.className='metric-note';panel.append(explanation);
  const meanings=['Share of citations pointing to an outdated regulation. Lower is better.','Share of questions with a relevant document among the first six results. Higher is better.','Share of relevant amendments retrieved. Higher is better.'];
  function updateMetric(){
    const i=select.selectedIndex;
    for (const bar of bars){
      const value=rows[i].cells[bar.index+1].textContent;
      bar.value.textContent=value;bar.fill.style.width=value;
    }
    explanation.textContent=meanings[i];
  }
  select.addEventListener('change',updateMetric);
  table.before(panel);table.hidden=true;updateMetric();

  const archive=document.querySelector('.repo-archive');
  let loaded=false;
  archive.addEventListener('toggle',async()=>{
    if (!archive.open || loaded) return;
    loaded=true;
    try{
      const response=await fetch('https://api.github.com/users/abdurhaq/repos?per_page=100&sort=pushed',{signal:AbortSignal.timeout(7000)});
      if (!response.ok) return;
      const excluded=new Set(['asof','sentiment-analyzer','diabetes-risk-predictor','abdurhaq.github.io']);
      const repos=(await response.json()).filter(r=>!r.fork&&!excluded.has(r.name.toLowerCase())).slice(0,6);
      if (!repos.length) return;
      const items=repos.map(repo=>{
        const link=document.createElement('a');link.className='repo-link';link.target='_blank';link.rel='noopener';
        link.href='https://github.com/abdurhaq/'+encodeURIComponent(repo.name);
        const name=document.createElement('strong');name.textContent=repo.name;
        const lang=document.createElement('small');lang.textContent=repo.language||'Repository';
        link.append(name,lang);return link;
      });
      document.getElementById('repoGrid').replaceChildren(...items);
    } catch { /* The static archive link also works offline. */ }
  });
  const form=document.getElementById('contactForm');
  const status=document.getElementById('formStatus');
  const submit=form.querySelector('button[type="submit"]');
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (submit.disabled) return;
    const data=new FormData(form);
    if (data.get('_honey')) return;
    const name=data.get('name').trim(), email=data.get('email').trim(), message=data.get('message').trim();
    if (!name || !message) {
      status.textContent='Please enter your name and message.';
      form.elements[!name?'name':'message'].focus();return;
    }
    submit.disabled=true;status.textContent='Sending…';
    try {
      const response=await fetch('https://formsubmit.co/ajax/abdurrahman7913@gmail.com',{
        method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({name,email,message,_replyto:email,_subject:'Portfolio message from '+name,_template:'table'}),
        signal:AbortSignal.timeout(15000)
      });
      if (!response.ok || String((await response.json()).success)!=='true') throw Error('Delivery failed');
      form.reset();status.textContent='Message sent. Thank you for reaching out.';
    } catch { status.textContent='Your message could not be sent. You can email me directly at abdurrahman7913@gmail.com.'; }
    finally {submit.disabled=false;}
  });
})();