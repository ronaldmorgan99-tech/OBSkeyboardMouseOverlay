function supported(url) {
  try {return new URL(url).origin==='https://play.geforcenow.com';} catch {return false;}
}
async function toggle(tab) {
  if (!Number.isInteger(tab.id)) return [];
  const tabId=tab.id, badge=(text)=>chrome.action.setBadgeText({tabId,text});
  if (!supported(tab.url)) {await badge('GFN');return [];}
  try {
    const files=['radar.js','mount.js','overlay.js'];
    const results=await chrome.scripting.executeScript({target:{tabId},files});
    // The host permission is scoped to the tab's main origin; Chrome may skip other origins.
    try {await chrome.scripting.executeScript({target:{tabId,allFrames:true},files:['radar.js','mount.js','frames.js']});} catch {}
    const enabled=results.some(r=>r.result===true);
    await badge(enabled?'ON':'');
    await chrome.action.setTitle({tabId,title:enabled?'Mouse trail on. Click to disable.':'Enable GeForce NOW mouse trail'});
    return results;
  }catch {await badge('!');return [];}
}
chrome.action.onClicked.addListener(toggle);
