// Google sign-in and Drive files. Scope drive.file: the site sees only the files it made itself.
const Drive = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/drive.file', API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
  const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  let token = '', till = 0, folder = '', user = null, lib = null; // the token stays in memory only
  const q = s => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  function gis() {
    return lib ||= new Promise((ok, no) => { if (window.google?.accounts?.oauth2) return ok(); const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('Google sign-in could not load. Check the internet connection.')); }; document.head.append(s); });
  }
  async function signIn(silent) {
    if (!CONFIG.GOOGLE_CLIENT_ID) throw new Error('Google sign-in needs a client ID in config.js. The README shows the steps.');
    await gis();
    await new Promise((ok, no) => google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.GOOGLE_CLIENT_ID, scope: SCOPE,
      callback: r => { if (r.error) return no(new Error('Google sign-in was not completed.')); if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return no(new Error('Tick the Google Drive box while signing in, or the site cannot save files.')); token = r.access_token; till = Date.now() + (r.expires_in - 60) * 1000; ok(); },
      error_callback: () => no(new Error('The Google window was closed before signing in.'))
    }).requestAccessToken({ prompt: silent ? '' : 'select_account' }));
    user = (await (await call('https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)')).json()).user; return user;
  }
  async function call(url, o = {}, again = true) {
    if (!token || Date.now() > till) { if (!user && !token) throw new Error('Sign in with Google first.'); await signIn(true); }
    const r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + token } });
    if (r.status === 401 && again) { till = 0; return call(url, o, false); }
    if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error('Google Drive: ' + (e.error?.message || r.status)); }
    return r;
  }
  async function find(query, fields = 'files(id,name,modifiedTime,size,webViewLink)') {
    const out = []; let page = '';
    do { const j = await (await call(`${API}?q=${encodeURIComponent(query)}&orderBy=modifiedTime desc&pageSize=100&fields=nextPageToken,${fields}${page && '&pageToken=' + page}`)).json(); out.push(...(j.files || [])); page = j.nextPageToken || ''; } while (page); return out;
  }
  async function dir() {
    if (folder) return folder;
    const f = await find(`name='${q(CONFIG.DRIVE_FOLDER)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    if (f.length) return folder = f[f.length - 1].id;
    return folder = (await (await call(API + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: CONFIG.DRIVE_FOLDER, mimeType: 'application/vnd.google-apps.folder' }) })).json()).id;
  }
  async function save(name, data, id, mime = XLSX) {
    const meta = id ? { name } : { name, parents: [await dir()] }, b = 'est' + Date.now().toString(36);
    const body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${mime}\r\n\r\n`, data, `\r\n--${b}--`]);
    return (await call(`${UP}${id ? '/' + id : ''}?uploadType=multipart&fields=id,name,modifiedTime,webViewLink`, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body })).json();
  }
  return {
    XLSX, signIn, save, get user() { return user; },
    signOut() { if (token && window.google) google.accounts.oauth2.revoke(token, () => {}); token = ''; till = 0; folder = ''; user = null; },
    list: async () => find(`'${await dir()}' in parents and mimeType='${XLSX}' and trashed=false`),
    named: async n => (await find(`'${await dir()}' in parents and name='${q(n)}' and trashed=false`))[0],
    bytes: async id => (await call(`${API}/${id}?alt=media`)).arrayBuffer(),
    trash: async id => { await call(`${API}/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' }); }
  };
})();
