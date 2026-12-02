// 구글 로그인 + 구글 시트 서버 호출 (홈·장소·한마디 공통)
(function(){
  const C = window.APP_CONFIG || {};
  const TK = 'su-yuna-token';
  const listeners = [];
  let gisReady = false, pending = [];

  function getTok(){
    try{ const t = JSON.parse(localStorage.getItem(TK)); if(t && t.exp*1000 > Date.now() + 60000) return t; }catch(e){}
    return null;
  }
  function parseJwt(t){
    const b = t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const s = atob(b);
    return JSON.parse(decodeURIComponent(Array.from(s).map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')));
  }
  function emit(){ const u = Auth.user(); listeners.forEach(f => { try{ f(u); }catch(e){} }); }

  const Auth = {
    configured: !!(C.GOOGLE_CLIENT_ID && !/^PASTE/.test(C.GOOGLE_CLIENT_ID) && C.API_URL && !/^PASTE/.test(C.API_URL)),
    user(){ const t = getTok(); return t ? {name:t.name, email:t.email, picture:t.picture} : null; },
    onChange(fn){ listeners.push(fn); },
    signOut(){
      try{ localStorage.removeItem(TK); }catch(e){}
      try{ google.accounts.id.disableAutoSelect(); }catch(e){}
      emit();
    },
    renderButton(el){
      if(!el) return;
      const go = () => { el.innerHTML = ''; google.accounts.id.renderButton(el, {theme:'outline', size:'large', shape:'pill', text:'signin_with', locale:'ko', width:260}); };
      gisReady ? go() : pending.push(go);
    },
    refresh(){ if(gisReady) try{ google.accounts.id.prompt(); }catch(e){} },
    async api(action, data){
      if(!Auth.configured) throw new Error('SETUP');
      const t = getTok();
      if(!t){ Auth.refresh(); throw new Error('LOGIN'); }
      let r;
      try{
        r = await fetch(C.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({token:t.raw, action, data:data||{}})});
      }catch(e){ throw new Error('OFFLINE'); }
      const j = await r.json();
      if(j.error === 'AUTH'){ try{ localStorage.removeItem(TK); }catch(e){} emit(); throw new Error('DENIED'); }
      if(j.error) throw new Error(j.error);
      return j.result;
    },
    message(err){
      const m = String(err && err.message || err);
      return ({
        SETUP:'아직 구글 연결 설정 전이에요. 안내서대로 config.js를 채워 주세요.',
        LOGIN:'구글 계정으로 로그인해 주세요.',
        DENIED:'허용된 계정이 아니에요. 등록된 지메일로 로그인해 주세요.',
        OFFLINE:'인터넷 연결을 확인해 주세요.'
      })[m] || ('문제가 생겼어요: ' + m);
    }
  };

  function onCred(resp){
    const p = parseJwt(resp.credential);
    try{ localStorage.setItem(TK, JSON.stringify({raw:resp.credential, exp:p.exp, name:p.given_name || p.name || p.email, email:p.email, picture:p.picture})); }catch(e){}
    emit();
  }
  function initGis(){
    if(!window.google || !google.accounts) return;
    google.accounts.id.initialize({client_id:C.GOOGLE_CLIENT_ID, callback:onCred, auto_select:true, cancel_on_tap_outside:false, use_fedcm_for_prompt:true});
    gisReady = true; pending.forEach(f => f()); pending = [];
    if(!getTok()) Auth.refresh();
  }

  window.Auth = Auth;
  if(Auth.configured){
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = initGis;
    document.head.appendChild(s);
  }
})();
